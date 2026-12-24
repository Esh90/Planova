import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { type FurnitureItem, placeFurniture } from "@/core/layout/furniture";
import { GROUND_FLOOR_LIFT, UPPER_FLOOR_LIFT } from "../constants";
import type { Surface } from "../materials/surfaces";
import { QuadBuffer, planBox } from "../mesh/quadBuffer";
import { partsOf } from "./parts";

/** Plan directions of a piece's front and its right-hand side. */
const AXES: Record<FurnitureItem["facing"], { front: [number, number]; right: [number, number] }> = {
  front: { front: [0, -1], right: [1, 0] },
  back: { front: [0, 1], right: [-1, 0] },
  left: { front: [-1, 0], right: [0, -1] },
  right: { front: [1, 0], right: [0, 1] },
};

/** Every piece of furniture, merged into one geometry per surface so the whole house is a few draw calls. */
export function buildFurnitureMeshes(house: House): Partial<Record<Surface, BufferGeometry>> {
  const buffers = new Map<Surface, QuadBuffer>();
  for (const item of placeFurniture(house)) {
    const { front, right } = AXES[item.facing];
    const sideways = item.facing === "left" || item.facing === "right";
    const [cx, cy] = [item.x + item.w / 2, item.y + item.d / 2];
    const level = item.floor * house.storeyHeight + (item.floor === 0 ? GROUND_FLOOR_LIFT : UPPER_FLOOR_LIFT);
    const toPlan = (lx: number, lz: number): [number, number] => [cx + right[0] * lx + front[0] * lz, cy + right[1] * lx + front[1] * lz];
    for (const part of partsOf(item.kind, sideways ? item.d : item.w)) {
      // Turns are in quarter turns, so every box stays square to the plan.
      const [ax, ay] = toPlan(part.min[0], part.min[2]);
      const [bx, by] = toPlan(part.max[0], part.max[2]);
      const [min, max] = planBox(ax, ay, bx, by, level + part.min[1], level + part.max[1]);
      const buffer = buffers.get(part.surface) ?? new QuadBuffer();
      buffers.set(part.surface, buffer);
      buffer.addBox(min, max, (face) => face !== "-y");
    }
  }
  return Object.fromEntries([...buffers].map(([surface, buffer]) => [surface, buffer.toGeometry()]));
}
