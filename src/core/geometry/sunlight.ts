import type { House, Neighbour, Room } from "@/core/contracts";
import { type Collider, buildColliders } from "./collision";
import { OUTDOOR_ROOM_TYPES, SLAB_THICKNESS, WALL_THICKNESS } from "./constants";
import { solarMoment, sunPosition } from "./sun";

/** One patch of floor and how many hours of direct sun reach it in the day. */
export interface SunSample { x: number; y: number; floor: number; roomId: string; hours: number }

export interface SunlightMap {
  samples: SunSample[];
  /** Average hours of direct sun on each indoor room's floor. */
  rooms: Record<string, number>;
  /** Patch size in metres. */
  spacing: number;
  /** Hours the sun is up enough to count, the most any patch could get. */
  daylightHours: number;
}

/** The day is checked every half hour between these solar hours. */
const FIRST_HOUR = 5;
const LAST_HOUR = 19.5;
const STEP_HOURS = 0.5;
/** A sun lower than this is lost in haze and rooftops, so it does not count as direct sun. */
const LOW_SUN_DEG = 3;
/** Sun patches are measured just above the floor. */
const SAMPLE_HEIGHT = 0.05;
/** Nothing further than this along a ray can cast a shadow on the plot. */
const RAY_LENGTH = 120;

/** Ceiling slabs over indoor rooms, which the sun cannot pass, unlike the gaps of windows and doors. */
function slabs(house: House): Collider[] {
  return house.rooms.filter((room) => !OUTDOOR_ROOM_TYPES.has(room.type)).map((room) => {
    const top = (room.floor + 1) * house.storeyHeight;
    return { x0: room.x, y0: room.y, x1: room.x + room.w, y1: room.y + room.d, bottom: top - SLAB_THICKNESS, top };
  });
}

/** True if the ray from `o` along unit `d` hits the box before RAY_LENGTH (slab method). */
function hits(box: Collider, o: [number, number, number], d: [number, number, number]): boolean {
  let near = 1e-4, far = RAY_LENGTH;
  const lo = [box.x0, box.y0, box.bottom], hi = [box.x1, box.y1, box.top];
  for (let axis = 0; axis < 3; axis++) {
    if (Math.abs(d[axis]) < 1e-12) {
      if (o[axis] < lo[axis] || o[axis] > hi[axis]) return false;
      continue;
    }
    let t0 = (lo[axis] - o[axis]) / d[axis], t1 = (hi[axis] - o[axis]) / d[axis];
    if (t0 > t1) [t0, t1] = [t1, t0];
    near = Math.max(near, t0);
    far = Math.min(far, t1);
    if (near > far) return false;
  }
  return true;
}

function samplesIn(room: Room, spacing: number): [number, number][] {
  const inset = WALL_THICKNESS / 2 + spacing / 2;
  const along = (start: number, length: number) => {
    const count = Math.max(1, Math.floor((length - inset * 2) / spacing) + 1);
    const used = (count - 1) * spacing;
    return Array.from({ length: count }, (_, i) => start + length / 2 - used / 2 + i * spacing);
  };
  return along(room.x, room.w).flatMap((x) => along(room.y, room.d).map((y): [number, number] => [x, y]));
}

/**
 * Hours of direct sun on every indoor floor for one day, by tracing a ray towards the sun from each
 * patch every half hour. Walls, sills, slabs, parapets and neighbours block it; window and door gaps
 * let it through. Glass and furniture are ignored. `only`, when given, picks the rooms to measure; every
 * room still casts its shadow.
 */
export function sunlightMap(house: House, neighbours: Neighbour[], [year, month, day]: [number, number, number], spacing = 0.5, only?: (room: House["rooms"][number]) => boolean): SunlightMap {
  const blocks: Collider[] = [
    ...buildColliders(house),
    ...slabs(house),
    ...neighbours.map((n): Collider => {
      const xs = n.footprint.map(([x]) => x), ys = n.footprint.map(([, y]) => y);
      return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), bottom: 0, top: n.floors * house.storeyHeight };
    }),
  ];
  const suns: [number, number, number][] = [];
  for (let hour = FIRST_HOUR; hour <= LAST_HOUR; hour += STEP_HOURS) {
    const sun = sunPosition(house.plot, solarMoment(house.plot, year, month, day, hour));
    if (sun.altitudeDeg > LOW_SUN_DEG) suns.push(sun.direction);
  }
  const samples: SunSample[] = [];
  const rooms: Record<string, number> = {};
  for (const room of house.rooms.filter((r) => !OUTDOOR_ROOM_TYPES.has(r.type) && (!only || only(r)))) {
    const z = room.floor * house.storeyHeight + SAMPLE_HEIGHT;
    const points = samplesIn(room, spacing).map(([x, y]): SunSample => {
      const origin: [number, number, number] = [x, y, z];
      const lit = suns.filter((dir) => !blocks.some((box) => hits(box, origin, dir))).length;
      return { x, y, floor: room.floor, roomId: room.id, hours: lit * STEP_HOURS };
    });
    samples.push(...points);
    rooms[room.id] = points.reduce((sum, p) => sum + p.hours, 0) / Math.max(1, points.length);
  }
  return { samples, rooms, spacing, daylightHours: suns.length * STEP_HOURS };
}
