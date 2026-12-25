import type { Opening, Room } from "@/core/contracts";
import { type Interval, type Stair, alongWall, containsPoint, near, sharedWall, stairFlights } from "@/core/geometry";
import { DOOR_CORNER_GAP, DOOR_WIDTH, INNER_DOOR_WIDTH, KITCHEN_OPENING_MAX, OPEN_PASSAGE_WIDTH, STAIR_ZONE, STOREY_HEIGHT } from "./constants";
import { ENSUITE_PREFIX } from "./allocate";
import { openPlanDoors, sideOpenings } from "./extraOpenings";
import type { Frame } from "./frame";
import { type SideName, doorBetween, outsideOpening, sideOf, windowOn } from "./openingPlan";

const present = <T,>(value: T | null | undefined): value is T => value !== null && value !== undefined;
const NO_WINDOWS = new Set(["porch", "yard", "hall", "terrace", "stairs"]);

/** Doors off each hall: open passages into lounges, doors into everything else. */
function hallDoors(rooms: Room[], skip: (room: Room) => boolean): (Opening | null)[] {
  return rooms.filter((r) => r.type === "hall").flatMap((hall) => {
    const passage = Math.min(OPEN_PASSAGE_WIDTH, hall.w - 0.3);
    return rooms.filter((r) => r !== hall && !skip(r) && sharedWall(r, hall)).map((other) => (other.type === "lounge"
      ? doorBetween(`o-${other.id}-hall`, other, hall, passage, { kind: "open" })
      : doorBetween(`d-${other.id}`, hall, other, INNER_DOOR_WIDTH, { placement: "start" })));
  });
}

/** Windows on outer front and back walls, clear of doors on the same wall. */
function windows(rooms: Room[], frame: Frame, doors: Opening[], stairZone: Interval): (Opening | null)[] {
  const clearOf = (room: Room, y: number) => doors
    .filter((o) => o.between.includes(room.id) && o.axis === "x" && near(o.center[1], y))
    .map((o) => ({ from: alongWall(o) - o.width / 2, to: alongWall(o) + o.width / 2 }));
  return rooms.filter((room) => !NO_WINDOWS.has(room.type)).flatMap((room) => {
    const list: (Opening | null)[] = [];
    if (near(room.y, frame.porch)) {
      const avoid = clearOf(room, room.y);
      if (room.type === "lounge") avoid.push(stairZone);
      list.push(windowOn(`w-${room.id}`, room, "front", avoid));
    }
    if (near(room.y + room.d, frame.backEnd)) list.push(windowOn(`w-${room.id}-back`, room, "back", clearOf(room, room.y + room.d)));
    return list;
  });
}

/** Narrowest open yard worth a window: a side passage qualifies, the strip of yard at the back does not. */
const GARDEN_MIN_SIDE = 1;

/**
 * Windows onto gardens and courtyards, on the part of the wall each room shares with them, unless
 * that wall already has a window.
 */
function gardenWindows(rooms: Room[], doors: Opening[], windowsSoFar: Opening[]): (Opening | null)[] {
  const gardens = rooms.filter((r) => r.type === "yard" && Math.min(r.w, r.d) >= GARDEN_MIN_SIDE);
  return rooms.filter((room) => !NO_WINDOWS.has(room.type)).flatMap((room) => gardens.map((garden) => {
    const wall = sharedWall(room, garden);
    if (!wall) return null;
    const side: SideName = wall.axis === "x" ? (near(wall.at, room.y) ? "front" : "back") : (near(wall.at, room.x) ? "left" : "right");
    const edge = sideOf(room, side);
    const windowed = windowsSoFar.some((w) => w.between.includes(room.id) && w.axis === edge.axis
      && near(w.axis === "x" ? w.center[1] : w.center[0], edge.at));
    if (windowed) return null;
    const taken = doors.filter((o) => o.between.includes(room.id) && o.axis === edge.axis
      && near(o.axis === "x" ? o.center[1] : o.center[0], edge.at))
      .map((o) => ({ from: alongWall(o) - o.width / 2, to: alongWall(o) + o.width / 2 }));
    return windowOn(`w-${room.id}-${garden.id}`, room, side, [{ from: edge.from, to: wall.from }, { from: wall.to, to: edge.to }, ...taken]);
  }));
}

/** Where each flight comes up through the terrace, an open passage leads into the room behind it. */
function stairArrivals(rooms: Room[]): (Opening | null)[] {
  const flights = stairFlights({ rooms, storeyHeight: STOREY_HEIGHT });
  // Where another flight starts, a second passage beside the stair leads back round to its first step.
  const sides = flights.slice(0, -1).map((stair) => besideStair(rooms, stair));
  return [...sides, ...flights.map((stair) => stairArrival(rooms, stair))];
}

/** Clear of the stair's side, so someone walking round it never brushes its rail. */
const BESIDE = { offset: 0.65, width: 0.8 };

function besideStair(rooms: Room[], stair: Stair): Opening | null {
  const at: [number, number] = [stair.x - BESIDE.offset, stair.y + stair.d];
  const upper = rooms.filter((r) => r.floor === stair.floor + 1);
  const front = upper.find((r) => containsPoint(r, [at[0], at[1] - DOOR_CORNER_GAP]));
  const back = upper.find((r) => containsPoint(r, [at[0], at[1] + DOOR_CORNER_GAP]));
  if (!front || !back || front === back) return null;
  const wall = sharedWall(front, back);
  if (!wall || wall.axis !== "x" || at[0] - BESIDE.width / 2 < wall.from + DOOR_CORNER_GAP) return null;
  return {
    id: `o-stair-side-${stair.floor + 1}`, kind: "open", between: [back.id, front.id], floor: front.floor, center: [at[0], wall.at],
    width: BESIDE.width, axis: "x", sill: 0, head: STOREY_HEIGHT - 0.4, screen: "none",
  };
}

function stairArrival(rooms: Room[], stair: Stair): Opening | null {
  const top: [number, number] = [stair.x + stair.w / 2, stair.y + stair.d];
  const upper = rooms.filter((r) => r.floor === stair.floor + 1);
  const hole = upper.find((r) => containsPoint(r, [top[0], top[1] - DOOR_CORNER_GAP]));
  const landing = upper.find((r) => containsPoint(r, [top[0], top[1] + DOOR_CORNER_GAP]));
  if (!hole || !landing || hole === landing) return null;
  const wall = sharedWall(hole, landing);
  if (!wall || wall.axis !== "x") return null;
  const width = OPEN_PASSAGE_WIDTH;
  const center = Math.min(Math.max(top[0], wall.from + DOOR_CORNER_GAP + width / 2), wall.to - DOOR_CORNER_GAP - width / 2);
  return {
    id: stair.floor === 0 ? "o-stair" : `o-stair-${stair.floor + 1}`, kind: "open", between: [hole.id, landing.id], floor: hole.floor, center: [center, wall.at],
    width, axis: "x", sill: 0, head: STOREY_HEIGHT - 0.4, screen: "none",
  };
}

/** Openings for a generated plan: the main door, hall doors, the kitchen opening and windows. */
export function planOpenings(rooms: Room[], frame: Frame, openKitchen: boolean): Opening[] {
  const find = (id: string) => rooms.find((r) => r.id === id);
  const lounge = find("lounge");
  const kitchen = find("kitchen");
  // Keep the lounge's right strip free, so a stair can go there if the family adds a floor.
  const stairZone = { from: frame.bodyWidth - STAIR_ZONE, to: frame.bodyWidth };
  const clearOfStair = { from: -Infinity, to: stairZone.from };
  const kitchenOffLounge = Boolean(kitchen && lounge && sharedWall(kitchen, lounge));

  const doors: (Opening | null)[] = [];
  if (lounge) {
    doors.push(outsideOpening("d-main", lounge, "front", "door", DOOR_WIDTH, { avoid: [stairZone] }));
    const guest = find("guest-lounge");
    if (guest) doors.push(doorBetween("d-guest", lounge, guest, DOOR_WIDTH + 0.1));
    if (kitchen && kitchenOffLounge) {
      const wall = sharedWall(kitchen, lounge)!;
      const span = Math.min(wall.to, stairZone.from) - wall.from;
      doors.push(doorBetween("o-kitchen", lounge, kitchen, Math.min(KITCHEN_OPENING_MAX, span - 0.4),
        { kind: openKitchen ? "open" : "door", within: clearOfStair }));
    }
  }
  const isEnsuite = (room: Room) => room.id.startsWith(ENSUITE_PREFIX);
  doors.push(...hallDoors(rooms, (room) => isEnsuite(room) || (room.type === "kitchen" && kitchenOffLounge)), ...stairArrivals(rooms));
  // An attached washroom opens only off its own bedroom.
  doors.push(...rooms.filter(isEnsuite).map((wash) => {
    const bed = find(wash.id.slice(ENSUITE_PREFIX.length));
    return bed ? doorBetween(`d-${wash.id}`, bed, wash, INNER_DOOR_WIDTH, { placement: "end" }) : null;
  }));
  doors.push(...openPlanDoors(rooms, clearOfStair, openKitchen), ...sideOpenings(rooms));
  const placed = doors.filter(present);
  const frontWindows = windows(rooms, frame, placed, stairZone).filter(present);
  const porch = find("porch");
  const frontLawn = find("front-lawn");
  // The front lawn opens straight off the porch; there is no wall between them.
  const lawnPath = porch && frontLawn ? doorBetween("o-front-lawn", porch, frontLawn, Math.min(2, frontLawn.d - 0.4), { kind: "open" }) : null;
  return [...placed, ...(lawnPath ? [lawnPath] : []), ...frontWindows, ...gardenWindows(rooms, placed, frontWindows).filter(present)];
}
