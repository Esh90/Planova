import type { House, Opening, Vec3 } from "@/core/contracts";
import { OUTSIDE } from "./constants";
import { allOpenings, gateOpening } from "./openings";
import { containsPoint, rectCenter } from "./rect";
import { stairFlights } from "./stairs";

/** How far either side of a doorway a route passes, so it goes straight through. */
const DOOR_APPROACH = 0.45;
/** Where a route starts in the street, in front of the gate. */
const STREET_START = 1.5;
/** Stair entry points: beside the open first steps, and just past the top step. */
const STAIR_SIDE_STEP = 0.3;
const STAIR_FIRST_STEP = 0.25;
const STAIR_LANDING = 0.35;
/** Upstairs, routes first step this far to the side of the stair hole, so they never cut across it. */
const STAIR_HOLE_CLEARANCE = 0.45;

type Link = { to: string; via: Opening | "stair" };

function roomAt(house: House, floor: number, point: [number, number]): string | undefined {
  return house.rooms.find((room) => room.floor === floor && containsPoint(room, point))?.id;
}

/** A door marked as leading outside really leads to the open room beyond it, such as the porch. */
function farSide(house: House, opening: Opening): [string, string] {
  const [a, b] = opening.between;
  if (a !== OUTSIDE && b !== OUTSIDE) return [a, b];
  const inner = a === OUTSIDE ? b : a;
  const room = house.rooms.find((r) => r.id === inner);
  if (!room) return [a, b];
  const across = opening.axis === "x" ? 1 : 0;
  const away = Math.sign(opening.center[across] - rectCenter(room)[across]) || 1;
  const probe: [number, number] = [opening.center[0], opening.center[1]];
  probe[across] += away * DOOR_APPROACH;
  const beyond = roomAt(house, opening.floor, probe) ?? OUTSIDE;
  return a === OUTSIDE ? [beyond, b] : [a, beyond];
}

/** Rooms joined by doors, open passages, the gate and the stair. Windows don't count. */
export function roomLinks(house: House): Map<string, Link[]> {
  const links = new Map<string, Link[]>();
  const join = (a: string, b: string, via: Link["via"]) => {
    links.set(a, [...(links.get(a) ?? []), { to: b, via }]);
    links.set(b, [...(links.get(b) ?? []), { to: a, via }]);
  };
  for (const opening of allOpenings(house).filter((o) => o.kind !== "window")) join(...farSide(house, opening), opening);
  for (const stair of stairFlights(house)) {
    const lower = roomAt(house, stair.floor, [stair.x + stair.w / 2, stair.y + STAIR_FIRST_STEP]);
    const upper = roomAt(house, stair.floor + 1, [stair.x + stair.w / 2, stair.y + stair.d + STAIR_LANDING]);
    if (lower && upper) join(lower, upper, "stair");
  }
  return links;
}

/** Where a walk from the street starts: in front of the gate, or of the plot if there is no gate. */
export function streetStart(house: House): Vec3 {
  const gate = gateOpening(house);
  return gate ? [gate.center[0], gate.center[1] - STREET_START, 0] : [house.plot.width / 2, -STREET_START, 0];
}

function centerOf(house: House, id: string): Vec3 {
  const room = house.rooms.find((r) => r.id === id);
  return room ? [...rectCenter(room), room.floor * house.storeyHeight] : streetStart(house);
}

/** The rooms passed through on the shortest walk, including both ends, or null if there is no way. */
export function findRoute(house: House, fromId: string, toId: string): { rooms: string[]; links: Link[] } | null {
  const links = roomLinks(house);
  const distance = new Map<string, number>([[fromId, 0]]);
  const previous = new Map<string, { room: string; link: Link }>();
  const open = new Set([fromId]);
  while (open.size > 0) {
    const current = [...open].sort((a, b) => distance.get(a)! - distance.get(b)!)[0];
    open.delete(current);
    if (current === toId) break;
    for (const link of links.get(current) ?? []) {
      const [a, b] = [centerOf(house, current), centerOf(house, link.to)];
      const cost = distance.get(current)! + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      if (cost < (distance.get(link.to) ?? Infinity)) {
        distance.set(link.to, cost);
        previous.set(link.to, { room: current, link });
        open.add(link.to);
      }
    }
  }
  if (!distance.has(toId)) return null;
  const rooms = [toId];
  const used: Link[] = [];
  while (rooms[0] !== fromId) {
    const step = previous.get(rooms[0])!;
    rooms.unshift(step.room);
    used.unshift(step.link);
  }
  return { rooms, links: used };
}

function doorPoints(house: House, opening: Opening, from: string, toward: string): Vec3[] {
  const across = opening.axis === "x" ? 1 : 0;
  const level = opening.floor * house.storeyHeight;
  const side = (id: string) => {
    const room = house.rooms.find((r) => r.id === id);
    return room ? Math.sign(rectCenter(room)[across] - opening.center[across]) || 1 : 0;
  };
  const into = side(toward) || -side(from) || 1;
  const at = (offset: number): Vec3 => {
    const point: [number, number] = [opening.center[0], opening.center[1]];
    point[across] += offset * into;
    return [point[0], point[1], level];
  };
  return [at(-DOOR_APPROACH), at(0), at(DOOR_APPROACH)];
}

function stairPoints(house: House, goingUp: boolean, floor: number): Vec3[] {
  const stair = stairFlights(house).find((s) => s.floor === floor) ?? stairFlights(house)[0];
  const level = stair.floor * house.storeyHeight;
  const middle = stair.x + stair.w / 2;
  const firstStep = stair.y + STAIR_FIRST_STEP;
  const rise = (STAIR_FIRST_STEP / stair.d) * house.storeyHeight;
  const points: Vec3[] = [
    [stair.x - STAIR_SIDE_STEP, firstStep, level],
    [middle, firstStep, level + rise],
    [middle, stair.y + stair.d + STAIR_LANDING, level + house.storeyHeight],
    [stair.x - STAIR_HOLE_CLEARANCE, stair.y + stair.d + STAIR_LANDING, level + house.storeyHeight],
  ];
  return goingUp ? points : points.reverse();
}

/** Points to walk through, in plan coordinates with height, from one room's centre to another's. */
export function routeWaypoints(house: House, fromId: string, toId: string): Vec3[] | null {
  const route = findRoute(house, fromId, toId);
  if (!route) return null;
  const points: Vec3[] = [centerOf(house, fromId)];
  route.links.forEach((link, i) => {
    const [from, to] = [route.rooms[i], route.rooms[i + 1]];
    if (link.via === "stair") {
      const fromFloor = house.rooms.find((r) => r.id === from)?.floor ?? 0;
      const toFloor = house.rooms.find((r) => r.id === to)?.floor ?? 0;
      points.push(...stairPoints(house, toFloor > fromFloor, Math.min(fromFloor, toFloor)));
    } else {
      points.push(...doorPoints(house, link.via, from, to));
    }
  });
  points.push(centerOf(house, toId));
  return points;
}
