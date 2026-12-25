import type { Brief, House, Neighbour, Plot } from "@/core/contracts";
import { OUTDOOR_ROOM_TYPES, isWalkableRoom, sunlightMap } from "@/core/geometry";
import { generatePlan } from "./generatePlan";
import { programFor } from "./program";

/** One plan the family can choose, with a name, a one-line summary and why it suits this plot. */
export interface LayoutOption { id: string; title: string; summary: string; reasons: string[]; score: number; house: House }

/** Ways to read the same brief, each adding one idea about the shape of the house. */
const IDEAS: { id: string; words: string[]; floors?: 2 }[] = [
  { id: "as-asked", words: [] },
  { id: "open", words: ["open plan"] },
  { id: "l-shaped", words: ["L-shaped with a garden"] },
  { id: "courtyard", words: ["courtyard"] },
  { id: "back-garden", words: ["big back garden"] },
  { id: "open-garden", words: ["open plan", "big back garden"] },
  { id: "front-lawn", words: ["front lawn"] },
  { id: "side-entrance", words: ["side entrance"] },
  { id: "open-lawn", words: ["open plan", "front lawn"] },
  { id: "open-side", words: ["open plan", "side entrance"] },
  { id: "courtyard-lawn", words: ["courtyard", "front lawn"] },
  { id: "courtyard-side", words: ["courtyard", "side entrance"] },
  { id: "l-shaped-lawn", words: ["L-shaped with a garden", "front lawn"] },
  { id: "garden-lawn", words: ["big back garden", "front lawn"] },
  { id: "garden-side", words: ["big back garden", "side entrance"] },
  { id: "two-floors", words: [], floors: 2 },
  { id: "two-floors-garden", words: ["big back garden"], floors: 2 },
];

/** How much each quality counts when ranking plans: our own judgement, shown to the family as reasons. */
const WEIGHT = { leftoverSqm: 0.6, missingBedroom: 40, missingWashroom: 12, gardenPerSqm: 0.6, gardenMax: 18, sunHour: 4, roomySqm: 0.8, oneFloor: 6 };
/** The first winter day of the year the plan is judged on, when sun matters most in Pakistan. */
const WINTER: [number, number] = [11, 21];
const GARDEN_MIN_SIDE = 2;
/** Plans are judged on one fixed year, so the same plot and brief always rank the same way. */
const JUDGED_YEAR = 2026;

/** Space no one asked for: the sitting rooms and stores that fill a column when the rooms run out. */
export const leftoverArea = (house: House) => house.rooms
  .filter((r) => /^(lounge|store)-(left|right|row)/.test(r.id))
  .reduce((sum, r) => sum + r.w * r.d, 0);

const outdoorArea = (house: House) => house.rooms
  .filter((r) => OUTDOOR_ROOM_TYPES.has(r.type) && r.type !== "porch" && r.floor === 0 && isWalkableRoom(r) && Math.min(r.w, r.d) >= GARDEN_MIN_SIDE)
  .reduce((sum, r) => sum + r.w * r.d, 0);

function titleOf(house: House): string {
  const has = (id: string) => house.rooms.some((r) => r.id === id);
  const floors = Math.max(...house.rooms.map((r) => r.floor)) + 1;
  const shape = has("dining") ? "Open plan" : has("garden") ? "L-shaped" : has("courtyard") ? "Courtyard house" : "Central hall";
  const yard = house.rooms.find((r) => r.id === "yard");
  // Every feature is named, so no two layouts on offer share a name.
  const features = [
    has("garden") ? "garden beside it" : null,
    yard?.label === "Back garden" && !has("garden") ? "back garden" : null,
    has("front-lawn") ? "front lawn" : null,
    has("side-garden") ? "corner garden" : has("side-passage") ? "side entrance" : null,
  ].filter(Boolean);
  const storeys = floors === 1 ? "" : floors === 2 ? ", two floors" : `, ${floors} floors`;
  const joined = features.length > 1 ? `${features.slice(0, -1).join(", ")} and ${features.at(-1)}` : features[0];
  return `${shape}${joined ? ` with ${joined}` : ""}${storeys}`;
}

/** A plan's fingerprint, so two ideas that come out the same are offered once. */
const fingerprint = (house: House) => house.rooms.map((r) => `${r.id}:${r.floor}:${r.x.toFixed(1)},${r.y.toFixed(1)},${r.w.toFixed(1)},${r.d.toFixed(1)}`).sort().join("|");

/**
 * Plans for this plot and family, best first. Every idea is generated in plain code, then judged on
 * whether it keeps the rooms asked for, how much garden it leaves, winter sun in the living rooms,
 * room sizes and staying on one floor. `page` steps through the next best when none of these suit.
 */
/** Ranking only compares lounges, so their sun is measured on a coarser grid than the sun map shows: our own choice, for speed. */
const RANKING_SPACING = 1;
const isLiving = (room: { type: string }) => room.type === "lounge" || room.type === "guestLounge";
/** The same plot and family give the same ranking, so recent ones are kept rather than worked out again. */
const RECENT = 12;
const ranked = new Map<string, LayoutOption[]>();

/**
 * Every layout idea for the plot and family, ranked best first, a page at a time. Working them all out
 * takes a moment, so each ranking is kept and the next page, or the house drawn from the best, reuses it.
 */
export function layoutOptions(plot: Plot, brief: Brief, { count = 3, page = 0, neighbours = [] as Neighbour[], year = JUDGED_YEAR } = {}): LayoutOption[] {
  const key = JSON.stringify([plot.width, plot.depth, plot.bearingDeg, plot.center, brief, neighbours, year]);
  let options = ranked.get(key);
  if (!options) {
    options = rankAll(plot, brief, neighbours, year);
    ranked.set(key, options);
    if (ranked.size > RECENT) ranked.delete(ranked.keys().next().value ?? key);
  }
  const start = (page * count) % Math.max(1, options.length);
  return [...options, ...options].slice(start, start + Math.min(count, options.length));
}

function rankAll(plot: Plot, brief: Brief, neighbours: Neighbour[], year: number): LayoutOption[] {
  const wanted = programFor(brief);
  const seen = new Set<string>();
  const options: LayoutOption[] = [];
  for (const idea of IDEAS) {
    // Ideas that change the number of floors are only offered when the family hasn't chosen one.
    if (idea.floors && brief.floors) continue;
    const house = generatePlan(plot, { ...brief, floors: idea.floors ?? brief.floors, mustHaves: [...brief.mustHaves, ...idea.words] });
    const key = fingerprint(house);
    if (seen.has(key)) continue;
    seen.add(key);
    const bedrooms = house.rooms.filter((r) => r.type === "bedroom").length;
    // An idea that couldn't fit at all comes back as a bare fallback with no bedroom: it is no choice to offer.
    if (bedrooms === 0 && wanted.bedrooms.length > 0) continue;
    const washrooms = house.rooms.filter((r) => r.type === "washroom").length;
    const garden = outdoorArea(house);
    const sun = sunlightMap(house, neighbours, [year, ...WINTER], RANKING_SPACING, isLiving);
    const living = house.rooms.filter(isLiving);
    const livingSun = living.reduce((sum, r) => sum + (sun.rooms[r.id] ?? 0), 0) / Math.max(1, living.length);
    const indoor = house.rooms.filter((r) => !OUTDOOR_ROOM_TYPES.has(r.type) && r.type !== "hall");
    const roomy = indoor.reduce((sum, r) => sum + r.w * r.d, 0) / Math.max(1, indoor.length);
    const oneFloor = house.rooms.every((r) => r.floor === 0);
    const leftover = leftoverArea(house);
    const missingBedrooms = Math.max(0, wanted.bedrooms.length - bedrooms);
    const missingWashrooms = Math.max(0, wanted.washrooms - washrooms);
    const score = -leftover * WEIGHT.leftoverSqm - missingBedrooms * WEIGHT.missingBedroom - missingWashrooms * WEIGHT.missingWashroom
      + Math.min(WEIGHT.gardenMax, garden * WEIGHT.gardenPerSqm) + livingSun * WEIGHT.sunHour + roomy * WEIGHT.roomySqm
      + (oneFloor && brief.floors !== 2 ? WEIGHT.oneFloor : 0);
    const reasons = [
      missingBedrooms === 0 ? `Keeps all ${bedrooms} bedroom${bedrooms === 1 ? "" : "s"}` : `${bedrooms} of ${wanted.bedrooms.length} bedrooms fit`,
      garden > 0 ? `${Math.round(garden)} m² of garden` : "Paved yard, no garden",
      `${livingSun.toFixed(1)} h of winter sun in the lounge`,
      oneFloor ? "Everything on one floor" : "Bedrooms upstairs, living below",
    ];
    options.push({ id: idea.id, title: titleOf(house), summary: `${bedrooms} bed, ${washrooms} bath, about ${Math.round(roomy)} m² per room`, reasons, score, house });
  }
  options.sort((a, b) => b.score - a.score);
  // Two plans that come out with the same name and sizes look the same to a family; the better one stays.
  const distinct = options.filter((o, i) => options.findIndex((other) => other.title === o.title && other.summary === o.summary) === i);
  return distinct;
}
