import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { stairFlights, subtractAll } from "@/core/geometry";
import { GROUND_FLOOR_LIFT, UPPER_FLOOR_LIFT } from "../constants";
import { type FloorSurface, floorSurfaceFor } from "../materials/surfaces";
import { QuadBuffer, planBox } from "./quadBuffer";

export type FloorMeshes = Partial<Record<FloorSurface, BufferGeometry>>;

/** One flat finish per room, grouped by surface so each surface is a single draw call. */
export function buildFloorMeshes(house: House): FloorMeshes {
  const buffers = new Map<FloorSurface, QuadBuffer>();
  const flights = stairFlights(house);
  for (const room of house.rooms) {
    const surface = floorSurfaceFor(room, house);
    const buffer = buffers.get(surface) ?? new QuadBuffer();
    buffers.set(surface, buffer);
    const height = room.floor * house.storeyHeight + (room.floor === 0 ? GROUND_FLOOR_LIFT : UPPER_FLOOR_LIFT);
    const holes = flights.filter((stair) => room.floor === stair.floor + 1);
    for (const part of subtractAll([room], holes)) {
      const [min, max] = planBox(part.x, part.y, part.x + part.w, part.y + part.d, height, height);
      buffer.addBox(min, max, (face) => face === "+y");
    }
  }
  return Object.fromEntries([...buffers].map(([surface, buffer]) => [surface, buffer.toGeometry()]));
}
