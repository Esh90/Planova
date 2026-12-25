import type { Opening, Room } from "@/core/contracts";
import { type Interval, sharedWall } from "@/core/geometry";
import { DOOR_CORNER_GAP, DOOR_WIDTH, INNER_DOOR_WIDTH, KITCHEN_OPENING_MAX, OPEN_PASSAGE_WIDTH } from "./constants";
import { doorBetween, outsideOpening } from "./openingPlan";

/** A side gate onto the second street of a corner plot: wide enough to walk a bicycle through. */
const SIDE_GATE_WIDTH = 1.2;
/** The opening from the lounge into the dining space, as wide as the stair allows. */
const DINING_OPENING_MAX = 3.2;
/** Room types that may take the side door, best first. */
const SIDE_DOOR_ROOMS = ["kitchen", "store", "lounge", "prayer"] as const;

const find = (rooms: Room[], id: string) => rooms.find((r) => r.id === id);
/** An open way across a strip's short side: everything but a little margin at each corner. */
const across = (room: Room) => Math.min(room.w, room.d) - DOOR_CORNER_GAP * 2;

/**
 * Open plans: one wide opening from the lounge, the kitchen open to dining, a door into every other
 * room, and a back door to the yard from the kitchen or a sitting room, since there is no hall to reach it.
 */
export function openPlanDoors(rooms: Room[], clearOfStair: Interval, openKitchen: boolean): (Opening | null)[] {
  const dining = find(rooms, "dining");
  const lounge = find(rooms, "lounge");
  if (!dining || !lounge) return [];
  const wall = sharedWall(lounge, dining);
  const span = wall ? Math.min(wall.to, clearOfStair.to) - wall.from - DOOR_CORNER_GAP * 2 : 0;
  const doors: (Opening | null)[] = [
    doorBetween("o-dining", lounge, dining, Math.min(DINING_OPENING_MAX, span), { kind: "open", within: clearOfStair }),
  ];
  for (const other of rooms.filter((r) => r !== dining && r !== lounge && r.floor === 0 && sharedWall(r, dining))) {
    if (other.type === "kitchen") {
      const shared = sharedWall(other, dining)!;
      const width = Math.min(KITCHEN_OPENING_MAX, shared.to - shared.from - 0.4);
      doors.push(doorBetween("o-kitchen", dining, other, width, { kind: openKitchen ? "open" : "door" }));
    } else if (other.type !== "guestLounge" && other.type !== "yard" && !other.id.startsWith("ensuite-")) {
      doors.push(doorBetween(`d-${other.id}`, dining, other, INNER_DOOR_WIDTH, { placement: "start" }));
    }
  }
  const yard = find(rooms, "yard");
  const backDoorRoom = yard && SIDE_DOOR_ROOMS.map((type) => rooms.find((r) => r.type === type && r.floor === 0 && sharedWall(r, yard))).find(Boolean);
  if (yard && backDoorRoom) doors.push(doorBetween("d-back", backDoorRoom, yard, DOOR_WIDTH));
  return doors;
}

/**
 * A side passage or side garden: open to the porch and the back yard, a side door from the kitchen
 * or the nearest room that suits one, and on a corner plot a gate to the side street.
 */
export function sideOpenings(rooms: Room[]): (Opening | null)[] {
  const strip = find(rooms, "side-passage") ?? find(rooms, "side-garden");
  if (!strip) return [];
  const porch = find(rooms, "porch");
  const yard = find(rooms, "yard");
  const openings: (Opening | null)[] = [
    porch ? doorBetween("o-side-front", porch, strip, across(strip), { kind: "open" }) : null,
    yard ? doorBetween("o-side-back", strip, yard, across(strip), { kind: "open" }) : null,
  ];
  const touching = rooms.filter((r) => r.floor === 0 && sharedWall(r, strip));
  const doorRoom = SIDE_DOOR_ROOMS.map((type) => touching.find((r) => r.type === type)).find(Boolean);
  if (doorRoom) openings.push(doorBetween("d-side", doorRoom, strip, DOOR_WIDTH));
  if (strip.id === "side-garden") {
    openings.push(outsideOpening("gate-side", strip, "right", "open", Math.min(SIDE_GATE_WIDTH, OPEN_PASSAGE_WIDTH + 0.1)));
  }
  return openings;
}
