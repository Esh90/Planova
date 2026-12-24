import type { House, Room } from "@/core/contracts";
import { PARAPET_HEIGHT, WALL_THICKNESS, near } from "@/core/geometry";
import type { Surface } from "../materials/surfaces";
import { planBox } from "../mesh/quadBuffer";

/** A box of facade detail in world coordinates. */
export interface FacadeBox { surface: Surface; min: readonly [number, number, number]; max: readonly [number, number, number] }

/** The street-facing wall line behind the porch, the rooms along it, and the height of the roof line. */
export interface Front { line: number; face: number; rooms: Room[]; top: number }

export function frontOf(house: House): Front | null {
  const porch = house.rooms.find((r) => r.type === "porch" && r.floor === 0);
  if (!porch) return null;
  const line = porch.y + porch.d;
  const rooms = house.rooms.filter((r) => near(r.y, line) && r.floor >= 0);
  const top = (Math.max(...house.rooms.map((r) => r.floor)) + 1) * house.storeyHeight + PARAPET_HEIGHT;
  return { line, face: line - WALL_THICKNESS / 2, rooms, top };
}

export const box = (surface: Surface, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number): FacadeBox => {
  const [min, max] = planBox(x0, y0, x1, y1, z0, z1);
  return { surface, min, max };
};
