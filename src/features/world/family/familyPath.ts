import type { House, Room, Vec3 } from "@/core/contracts";
import { type Collider, OUTSIDE, planRoute, rectCenter, routeWaypoints, streetStart } from "@/core/geometry";
import { roomAt } from "../avatar/route";

/** People sharing a room stand apart: offsets from its centre, in metres, by place in the family. */
const SPOTS: [number, number][] = [[0, 0], [0.7, 0.2], [-0.7, -0.2], [0.2, 0.7], [-0.2, -0.7], [0.7, -0.6]];
/** Spots keep this far inside the walls. */
const SPOT_INSET = 0.45;

/** Where someone stands in a room, or in the street when they are out. */
export function spotIn(house: House, room: Room | null, slot: number): Vec3 {
  if (!room) return streetStart(house);
  const [cx, cy] = rectCenter(room);
  const [ox, oy] = SPOTS[slot % SPOTS.length];
  const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
  const x = clamp(cx + ox, room.x + SPOT_INSET, room.x + room.w - SPOT_INSET);
  const y = clamp(cy + oy, room.y + SPOT_INSET, room.y + room.d - SPOT_INSET);
  return [x, y, room.floor * house.storeyHeight];
}

/**
 * The walk from where someone is to where they are going, through doors and round furniture.
 * Null if there is no way, in which case they simply appear there.
 */
export function familyPath(house: House, from: Vec3, to: Vec3, colliders: Collider[]): Vec3[] | null {
  const waypoints = routeWaypoints(house, roomAt(house, from) ?? OUTSIDE, roomAt(house, to) ?? OUTSIDE);
  if (!waypoints || waypoints.length < 2) return null;
  return planRoute(house, [from, ...waypoints.slice(1, -1), to], colliders);
}
