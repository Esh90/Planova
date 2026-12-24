import type { House, Neighbour, Vec3 } from "@/core/contracts";
import { type Collider, buildColliders, floorHeightAt, resolveMove } from "./collision";

const STEP = 0.05;
const MAX_STEPS_PER_LEG = 4000;

/**
 * Walks through the points with collisions on, as the first-person camera and avatars do, and returns
 * where the walker ends up. Used to prove a route really is walkable.
 */
export function simulateWalk(house: House, points: Vec3[], neighbours: Neighbour[] = [], extra: Collider[] = []): Vec3 {
  const colliders = buildColliders(house, neighbours, extra);
  let [x, y, feet] = points[0];
  for (const [tx, ty] of points.slice(1)) {
    for (let i = 0; i < MAX_STEPS_PER_LEG && Math.hypot(tx - x, ty - y) > STEP; i++) {
      const length = Math.hypot(tx - x, ty - y);
      [x, y] = resolveMove(colliders, [x + ((tx - x) / length) * STEP, y + ((ty - y) / length) * STEP], feet);
      feet = floorHeightAt(house, [x, y], feet);
    }
  }
  return [x, y, feet];
}
