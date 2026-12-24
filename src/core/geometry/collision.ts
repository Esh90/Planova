import type { House, Neighbour, Room } from "@/core/contracts";
import { WALL_THICKNESS } from "./constants";
import { type Stair, flightAt, stairFlights, stairHeightAt } from "./stairs";
import { buildWallPieces } from "./wallPieces";

/** Walker sizes in metres. */
export const WALKER_RADIUS = 0.25;
/** Anything lower than this above your feet can be stepped over. */
export const STEP_HEIGHT = 0.3;
export const HEAD_HEIGHT = 1.8;
/** The first part of the stair is open at the side, so you can step on from the lounge. */
export const STAIR_SIDE_ENTRY = 0.6;
const RAIL_THICKNESS = 0.06;
const RAILING_HEIGHT = 1.0;
const NEIGHBOUR_HEIGHT = 30;
const PUSH_PASSES = 3;

/** A solid box in plan coordinates, between two heights. */
export interface Collider { x0: number; y0: number; x1: number; y1: number; bottom: number; top: number }

function stairColliders(house: House): Collider[] {
  const flights = stairFlights(house);
  return flights.flatMap((stair, i) => flightColliders(house, stair, i === flights.length - 1));
}

/**
 * A flight's solid sides. Above a lower flight there is no back rail, since that is where the lower
 * flight arrives; and only the top flight has a railing round its hole, since every other floor has
 * the next flight starting there instead.
 */
function flightColliders(house: House, stair: Stair, top: boolean): Collider[] {
  const level = stair.floor * house.storeyHeight;
  const upper = level + house.storeyHeight;
  const [x0, y0, x1, y1] = [stair.x, stair.y, stair.x + stair.w, stair.y + stair.d];
  const t = RAIL_THICKNESS / 2;
  return [
    // Its own floor: the stair's open side past the first steps, and its high end.
    { x0: x0 - t, y0: y0 + STAIR_SIDE_ENTRY, x1: x0 + t, y1, bottom: level, top: upper },
    ...(stair.floor === 0 ? [{ x0, y0: y1 - t, x1, y1: y1 + t, bottom: level, top: upper }] : []),
    // The floor above: the railing round the stair hole, on the top floor only.
    ...(top ? [
      { x0: x0 - t, y0, x1: x0 + t, y1, bottom: upper, top: upper + RAILING_HEIGHT },
      { x0: x1 - t, y0, x1: x1 + t, y1, bottom: upper, top: upper + RAILING_HEIGHT },
      { x0, y0: y0 - t, x1, y1: y0 + t, bottom: upper, top: upper + RAILING_HEIGHT },
    ] : []),
  ];
}

/**
 * Everything a walker can bump into: walls, sills, the stair sides and neighbouring buildings, plus
 * any `extra` solids such as furniture.
 */
export function buildColliders(house: House, neighbours: Neighbour[] = [], extra: Collider[] = []): Collider[] {
  const half = WALL_THICKNESS / 2;
  const walls = buildWallPieces(house).map((p): Collider => (p.axis === "x"
    ? { x0: p.from, y0: p.at - half, x1: p.to, y1: p.at + half, bottom: p.bottom, top: p.top }
    : { x0: p.at - half, y0: p.from, x1: p.at + half, y1: p.to, bottom: p.bottom, top: p.top }));
  const blocks = neighbours.map((n): Collider => {
    const xs = n.footprint.map(([x]) => x);
    const ys = n.footprint.map(([, y]) => y);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), bottom: 0, top: NEIGHBOUR_HEIGHT };
  });
  return [...walls, ...stairColliders(house), ...blocks, ...extra];
}

/** Moves a walker towards a point, sliding along anything in the way. Returns the new position. */
export function resolveMove(
  colliders: Collider[], [x, y]: readonly [number, number], feet: number, radius = WALKER_RADIUS,
): [number, number] {
  let [px, py] = [x, y];
  const low = feet + STEP_HEIGHT, high = feet + HEAD_HEIGHT;
  const blocking = colliders.filter((c) => c.bottom < high && c.top > low);
  for (let pass = 0; pass < PUSH_PASSES; pass++) {
    for (const c of blocking) {
      const nx = Math.min(Math.max(px, c.x0), c.x1);
      const ny = Math.min(Math.max(py, c.y0), c.y1);
      const [dx, dy] = [px - nx, py - ny];
      const distance = Math.hypot(dx, dy);
      if (distance >= radius) continue;
      if (distance > 1e-9) {
        [px, py] = [nx + (dx / distance) * radius, ny + (dy / distance) * radius];
      } else {
        // The centre is inside the box: leave by the nearest side.
        const exits: [number, number, number][] = [
          [px - c.x0, c.x0 - radius, py], [c.x1 - px, c.x1 + radius, py],
          [py - c.y0, px, c.y0 - radius], [c.y1 - py, px, c.y1 + radius],
        ];
        [, px, py] = exits.sort((a, b) => a[0] - b[0])[0];
      }
    }
  }
  return [px, py];
}

/** Height of the floor under a walker: the stair ramp, or the nearest storey to their feet. */
export function floorHeightAt(house: House, [x, y]: readonly [number, number], feet: number): number {
  const stair = flightAt(stairFlights(house), [x, y], feet, house.storeyHeight);
  if (stair) return stairHeightAt(stair, y, house.storeyHeight);
  const top = Math.max(0, ...house.rooms.map((room) => room.floor));
  const storey = Math.min(top, Math.max(0, Math.round(feet / house.storeyHeight)));
  return storey * house.storeyHeight;
}

/**
 * Narrowest room a person can stand in between its walls. Narrower open strips, such as a 0.5 m gap
 * left at the back of a plot for light and air, are not walkable spaces at all.
 */
export const MIN_WALKABLE_WIDTH = WALL_THICKNESS + WALKER_RADIUS * 2 + 0.05;

export const isWalkableRoom = (room: Pick<Room, "w" | "d">) => Math.min(room.w, room.d) >= MIN_WALKABLE_WIDTH;
