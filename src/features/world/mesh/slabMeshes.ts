import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { OUTDOOR_ROOM_TYPES, SLAB_THICKNESS, WALL_THICKNESS, type Rect, stairFlights, subtractAll } from "@/core/geometry";
import { QuadBuffer, planBox } from "./quadBuffer";

/** Slabs stop just inside the outer wall face, so the two never share a surface. */
const SLAB_OVERLAP = WALL_THICKNESS / 2 - 0.005;

export interface SlabMeshes { ceiling: BufferGeometry; roof: BufferGeometry }

/** One slab over every indoor room, with a hole for the stair. Undersides are ceilings. */
export function buildSlabMeshes(house: House): SlabMeshes {
  const ceiling = new QuadBuffer();
  const roof = new QuadBuffer();
  const flights = stairFlights(house);
  for (const room of house.rooms.filter((r) => !OUTDOOR_ROOM_TYPES.has(r.type))) {
    const grown: Rect = { x: room.x - SLAB_OVERLAP, y: room.y - SLAB_OVERLAP, w: room.w + SLAB_OVERLAP * 2, d: room.d + SLAB_OVERLAP * 2 };
    const holes = flights.filter((stair) => stair.floor === room.floor);
    const top = (room.floor + 1) * house.storeyHeight;
    for (const part of subtractAll([grown], holes)) {
      const [min, max] = planBox(part.x, part.y, part.x + part.w, part.y + part.d, top - SLAB_THICKNESS, top);
      ceiling.addBox(min, max, (face) => face === "-y");
      roof.addBox(min, max, (face) => face !== "-y");
    }
  }
  return { ceiling: ceiling.toGeometry(), roof: roof.toGeometry() };
}
