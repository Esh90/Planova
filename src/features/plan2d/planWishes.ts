import type { Brief, House } from "@/core/contracts";
import { extraId, type Program, programFor } from "@/core/layout/program";

/** A wish the family can switch on or off, in the words the plan generator understands. */
export interface WishToggle { id: string; label: string; phrase: string; on: (program: Program) => boolean }

export const WISHES: WishToggle[] = [
  { id: "attached", label: "Attached washrooms", phrase: "attached washroom for every bedroom", on: (p) => p.attached },
  { id: "open", label: "Open plan", phrase: "open plan", on: (p) => p.openPlan },
  { id: "frontLawn", label: "Front lawn", phrase: "front lawn", on: (p) => p.frontLawn },
  { id: "side", label: "Side entrance", phrase: "side entrance", on: (p) => p.side === "passage" },
  { id: "corner", label: "Corner plot", phrase: "corner plot", on: (p) => p.side === "corner" },
  { id: "prayer", label: "Prayer room", phrase: "prayer room", on: (p) => p.extras.some((e) => e.type === "prayer") },
  { id: "store", label: "Store room", phrase: "store room", on: (p) => p.extras.some((e) => e.type === "store") },
];

export const SHAPES: { id: Program["shape"]; label: string; phrase: string | null }[] = [
  { id: "standard", label: "Let the plot decide", phrase: null },
  { id: "rear-garden", label: "Back garden", phrase: "big back garden" },
  { id: "l-shaped", label: "L-shaped", phrase: "L-shaped with a garden" },
  { id: "courtyard", label: "Courtyard", phrase: "courtyard" },
];

const alone = (wish: string) => programFor({ people: [], mustHaves: [wish] });

/** Switches a wish on or off, removing it however the family first worded it. */
export function toggleWish(brief: Brief, wish: WishToggle, on: boolean): Brief {
  const kept = brief.mustHaves.filter((m) => !wish.on(alone(m)));
  return { ...brief, mustHaves: on ? [...kept, wish.phrase] : kept };
}

/** Sets the plan's shape, removing any shape the family asked for before. */
export function setShape(brief: Brief, shape: Program["shape"]): Brief {
  const kept = brief.mustHaves.filter((m) => alone(m).shape === "standard");
  const phrase = SHAPES.find((s) => s.id === shape)?.phrase;
  return { ...brief, mustHaves: phrase ? [...kept, phrase] : kept };
}

/** What the family asked for that this plot couldn't hold, in plain words. Empty when everything fits. */
export function shortfalls(brief: Brief, house: House): string[] {
  const wanted = programFor(brief);
  const count = (test: (id: string, type: string) => boolean) => house.rooms.filter((r) => test(r.id, r.type)).length;
  const bedrooms = count((_, type) => type === "bedroom");
  const washrooms = count((_, type) => type === "washroom");
  const attached = count((id) => id.startsWith("ensuite-"));
  const floors = Math.max(...house.rooms.map((r) => r.floor)) + 1;
  const notes: string[] = [];
  if (bedrooms < wanted.bedrooms.length) notes.push(`${bedrooms} of ${wanted.bedrooms.length} bedrooms fit`);
  if (washrooms < wanted.washrooms) notes.push(`${washrooms} of ${wanted.washrooms} washrooms fit`);
  if (wanted.attached && attached < Math.min(wanted.washrooms, wanted.bedrooms.length)) {
    notes.push(`${attached} of ${Math.min(wanted.washrooms, wanted.bedrooms.length)} bedrooms have an attached washroom`);
  }
  if (wanted.floors && floors !== wanted.floors) notes.push(`The plan has ${floors} floor${floors > 1 ? "s" : ""}, not ${wanted.floors}`);
  for (const extra of wanted.extras) if (!house.rooms.some((r) => r.id === extraId(extra.kind))) notes.push(`No room for the ${extra.label.toLowerCase()}`);
  return notes;
}
