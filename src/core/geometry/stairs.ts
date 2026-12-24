import type { House } from "@/core/contracts";
import { GEOMETRY_TOLERANCE } from "./constants";
import type { Rect } from "./rect";

/** Stair sizes in metres. These match the sample plan and are our own design choices. */
export const STAIR_WIDTH = 0.85;
/** Gap between the stair and the lounge's side wall. */
export const STAIR_SIDE_GAP = 0.15;
/** Space left in front of the first step. */
export const STAIR_FRONT_GAP = 0.45;
export const STAIR_RISER = 0.18;

/** A straight stair that climbs towards +y, from `floor` to the floor above. */
export interface Stair extends Rect { floor: number; steps: number }

/** Where the stair is, in a house with an upper floor. */
export function findStair(house: Pick<House, "rooms" | "storeyHeight">): Stair | null {
  return house.rooms.some((room) => room.floor > 0) ? stairPosition(house) : null;
}

/**
 * Where a stair goes, whether or not the house has an upper floor yet. A "stairs" room wins; otherwise
 * it runs along the right side of the lounge, as the sample plan does.
 */
export function stairPosition(house: Pick<House, "rooms" | "storeyHeight">): Stair | null {
  const steps = Math.round(house.storeyHeight / STAIR_RISER);
  const room = house.rooms.find((r) => r.type === "stairs" && r.floor === 0);
  if (room) return { x: room.x, y: room.y, w: room.w, d: room.d, floor: 0, steps };
  const lounge = house.rooms.find((r) => r.type === "lounge" && r.floor === 0);
  if (!lounge || lounge.d <= STAIR_FRONT_GAP + GEOMETRY_TOLERANCE) return null;
  return {
    x: lounge.x + lounge.w - STAIR_SIDE_GAP - STAIR_WIDTH,
    y: lounge.y + STAIR_FRONT_GAP,
    w: STAIR_WIDTH,
    d: lounge.d - STAIR_FRONT_GAP,
    floor: 0,
    steps,
  };
}

/** Height of a smooth ramp along the stair, clamped to its ends. Walking uses this, not the steps. */
export function stairHeightAt(stair: Stair, y: number, storeyHeight: number): number {
  const t = Math.min(1, Math.max(0, (y - stair.y) / stair.d));
  return (stair.floor + t) * storeyHeight;
}
