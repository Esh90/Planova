import type { House } from "@/core/contracts";
import { OUTDOOR_ROOM_TYPES, SLAB_THICKNESS, WALL_THICKNESS, planToWorld, rectCenter } from "@/core/geometry";

type V3 = [number, number, number];
/** A light and the room it belongs to, so rooms can be lit one at a time. */
export interface RoomLight { roomId: string; position: V3 }

/** Downlights sit on a grid this far apart, kept this far from walls. */
const DOWNLIGHT_SPACING = 1.6;
const DOWNLIGHT_INSET = 0.6;
/** Point lights hang this far below the ceiling. */
const LAMP_DROP = 0.35;

const ceilingOf = (house: House, floor: number) => (floor + 1) * house.storeyHeight - SLAB_THICKNESS;

function spread(start: number, length: number): number[] {
  const usable = length - DOWNLIGHT_INSET * 2;
  if (usable <= 0) return [start + length / 2];
  const count = Math.max(1, Math.round(usable / DOWNLIGHT_SPACING) + 1);
  return Array.from({ length: count }, (_, i) => start + DOWNLIGHT_INSET + (count === 1 ? usable / 2 : (usable * i) / (count - 1)));
}

/** Ceiling downlight positions in every indoor room, just under the ceiling. */
export function downlightPositions(house: House): RoomLight[] {
  return house.rooms.filter((room) => !OUTDOOR_ROOM_TYPES.has(room.type)).flatMap((room) => {
    const z = ceilingOf(house, room.floor) - 0.005;
    const inner = { x: room.x + WALL_THICKNESS / 2, y: room.y + WALL_THICKNESS / 2, w: room.w - WALL_THICKNESS, d: room.d - WALL_THICKNESS };
    return spread(inner.x, inner.w).flatMap((x) => spread(inner.y, inner.d).map((y) => ({ roomId: room.id, position: planToWorld([x, y, z]) })));
  });
}

/** One warm lamp position per indoor room, in world coordinates. */
export function lampPositions(house: House): RoomLight[] {
  return house.rooms.filter((room) => !OUTDOOR_ROOM_TYPES.has(room.type))
    .map((room) => ({ roomId: room.id, position: planToWorld([...rectCenter(room), ceilingOf(house, room.floor) - LAMP_DROP]) }));
}
