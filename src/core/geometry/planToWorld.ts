import type { Vec3 } from "@/core/contracts";

/**
 * The only place plan coordinates (x right, y away from the road, z up) become three.js
 * coordinates (x right, y up, z towards the viewer).
 */
export function planToWorld([x, y, z]: readonly [number, number, number]): Vec3 {
  return [x, z, -y];
}

/** The inverse of planToWorld. */
export function worldToPlan([x, y, z]: readonly [number, number, number]): Vec3 {
  return [x, -z, y];
}
