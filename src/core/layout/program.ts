import type { Brief, House, RoomType } from "@/core/contracts";
import { STYLE_FINISHES } from "./constants";

export interface BedroomSpec { label: string; ownerName?: string; elder: boolean }

/**
 * The overall shape of the plan. "l-shaped" leaves an open garden at one back corner; "courtyard"
 * puts an open court in the middle of the house, with rooms in front of it and behind it;
 * "rear-garden" stops the house short of the back for a lawn across the whole width.
 */
export type PlanShape = "standard" | "l-shaped" | "courtyard" | "rear-garden";

/** What the family needs, worked out from the brief, with defaults where the brief is silent. */
export interface Program {
  bedrooms: BedroomSpec[];
  washrooms: number;
  guestLounge: boolean | undefined;
  openKitchen: boolean;
  extras: { type: RoomType; label: string }[];
  floors: 1 | 2 | undefined;
  hasCar: boolean;
  shape: PlanShape;
  /** A lawn beside the driveway at the front, instead of paving across the whole width. */
  frontLawn: boolean;
  /** A corner plot with a second street at the side, or a side passage with its own entrance. */
  side: "none" | "passage" | "corner";
  /** One open lounge, dining and kitchen space instead of a hall down the middle. */
  openPlan: boolean;
  /** Each bedroom has its own washroom, opening off it, as many as there are washrooms. */
  attached: boolean;
  finishes: House["finishes"];
}

const MAX_BEDROOMS = 5;
const DEFAULT_BEDROOMS = 2;

const possessive = (name: string) => (name.toLowerCase().endsWith("s") ? `${name}' bedroom` : `${name}'s bedroom`);

/** One bedroom for the parents, one per elder, adult and couple of children; helpers are not counted. */
function bedroomsFromPeople(brief: Brief): BedroomSpec[] {
  const rooms: BedroomSpec[] = [];
  const parents = brief.people.filter((p) => p.role === "parent");
  if (parents.length > 0) rooms.push({ label: "Parents' bedroom", ownerName: parents.map((p) => p.name).join(" and "), elder: false });
  for (const person of brief.people.filter((p) => p.role === "elder")) rooms.push({ label: possessive(person.name), ownerName: person.name, elder: true });
  for (const person of brief.people.filter((p) => p.role === "adult")) rooms.push({ label: possessive(person.name), ownerName: person.name, elder: false });
  const children = brief.people.filter((p) => p.role === "child");
  for (let i = 0; i < children.length; i += 2) {
    const pair = children.slice(i, i + 2).map((p) => p.name);
    rooms.push({ label: pair.length === 1 ? possessive(pair[0]) : "Children's bedroom", ownerName: pair.join(" and "), elder: false });
  }
  return rooms;
}

/** Matches the brief's bedroom count, naming rooms after people where we can. */
function bedrooms(brief: Brief): BedroomSpec[] {
  const named = bedroomsFromPeople(brief);
  const count = Math.min(MAX_BEDROOMS, brief.bedrooms ?? (named.length || DEFAULT_BEDROOMS));
  const rooms = named.slice(0, count);
  while (rooms.length < count) rooms.push({ label: rooms.length === 0 ? "Main bedroom" : `Bedroom ${rooms.length + 1}`, elder: false });
  // Elders first, so they get the ground floor.
  return [...rooms.filter((r) => r.elder), ...rooms.filter((r) => !r.elder)];
}

const FRONT_LAWN = /front (lawn|garden)|(lawn|garden) (in|at the) front/g;

const wishes = (brief: Brief) => brief.mustHaves.join(" ").toLowerCase();

/**
 * The shape the family asked for, in their own words. A garden or lawn that isn't only at the front
 * makes an L-shaped plan.
 */
function shapeOf(brief: Brief): PlanShape {
  const wants = wishes(brief);
  if (/court ?yard|atrium|open court/.test(wants)) return "courtyard";
  if (/back ?(garden|yard|lawn)|rear (garden|lawn)|big (lawn|garden)/.test(wants)) return "rear-garden";
  if (/\bl[- ]?shaped?\b|side garden/.test(wants)) return "l-shaped";
  if (/garden|lawn/.test(wants.replace(FRONT_LAWN, ""))) return "l-shaped";
  return "standard";
}

/** A style named in the family's own words wins over the style picked from the list. */
function styleOf(brief: Brief): string {
  const wants = wishes(brief);
  if (/mediterranean|spanish|terracotta roof/.test(wants)) return "mediterranean";
  if (/industrial|exposed brick|brick (house|facade|front)|loft/.test(wants)) return "industrial";
  if (/(dark|black|charcoal) (facade|front|exterior|house)|contemporary/.test(wants)) return "contemporary-dark";
  return brief.style ?? "warm-minimal";
}

function extras(brief: Brief): Program["extras"] {
  const wants = brief.mustHaves.join(" ").toLowerCase();
  const list: Program["extras"] = [];
  if (/prayer|namaz|worship/.test(wants)) list.push({ type: "prayer", label: "Prayer room" });
  if (/store|storage/.test(wants)) list.push({ type: "store", label: "Store" });
  return list;
}

export function programFor(brief: Brief): Program {
  const cars = (brief.cars ?? []).filter((car) => car !== "none");
  return {
    bedrooms: bedrooms(brief),
    washrooms: brief.washrooms ?? 1,
    guestLounge: brief.separateGuestLounge ?? brief.guestsVisitOften,
    openKitchen: brief.kitchenStyle !== "closed",
    extras: extras(brief),
    floors: brief.floors === 1 || brief.floors === 2 ? brief.floors : undefined,
    hasCar: cars.length > 0,
    shape: shapeOf(brief),
    frontLawn: new RegExp(FRONT_LAWN.source).test(wishes(brief)),
    side: /corner (plot|house|site)|two (roads|streets)/.test(wishes(brief)) ? "corner"
      : /side (entrance|passage|door|lane)|service (lane|entrance)/.test(wishes(brief)) ? "passage" : "none",
    openPlan: /open[- ]?(plan|concept)|no (corridor|hall)/.test(wishes(brief)),
    attached: /attached|en-?suite|own (wash|bath)|private (wash|bath)/.test(wishes(brief)),
    finishes: STYLE_FINISHES[styleOf(brief)] ?? STYLE_FINISHES["warm-minimal"],
  };
}
