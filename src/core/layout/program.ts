import type { Brief, House, RoomType } from "@/core/contracts";
import { STYLE_FINISHES } from "./constants";

export interface BedroomSpec { label: string; ownerName?: string; elder: boolean }

/**
 * The overall shape of the plan. "l-shaped" leaves an open garden at one back corner; "courtyard"
 * puts an open court in the middle of the house, with rooms in front of it and behind it.
 */
export type PlanShape = "standard" | "l-shaped" | "courtyard";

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

/** The shape the family asked for, in their own words. A garden on its own makes an L-shaped plan. */
function shapeOf(brief: Brief): PlanShape {
  const wants = brief.mustHaves.join(" ").toLowerCase();
  if (/court ?yard|atrium|open court/.test(wants)) return "courtyard";
  if (/\bl[- ]?shaped?\b|garden|lawn/.test(wants)) return "l-shaped";
  return "standard";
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
    finishes: STYLE_FINISHES[brief.style ?? "warm-minimal"] ?? STYLE_FINISHES["warm-minimal"],
  };
}
