import type { House, Opening } from "@/core/contracts";
import { BOUNDARY_WALL_HEIGHT, GATE_MARGIN, GATE_WIDTH, GEOMETRY_TOLERANCE, OUTSIDE } from "./constants";

export const GATE_ID = "gate";

/** The street gate in the porch's front boundary wall. It is derived from the plan, never stored. */
export function gateOpening(house: House): Opening | null {
  const porch = house.rooms.find((room) => room.type === "porch" && room.floor === 0 && room.y < GEOMETRY_TOLERANCE);
  if (!porch) return null;
  const width = Math.min(GATE_WIDTH, porch.w - GATE_MARGIN * 2);
  if (width <= 0) return null;
  return {
    id: GATE_ID, kind: "open", between: [OUTSIDE, porch.id], floor: 0,
    center: [porch.x + porch.w / 2, porch.y], width, axis: "x",
    sill: 0, head: BOUNDARY_WALL_HEIGHT, screen: "none",
  };
}

/** The plan's openings plus the derived gate. */
export function allOpenings(house: House): Opening[] {
  const gate = gateOpening(house);
  return gate ? [...house.openings, gate] : house.openings;
}

/** Distance along the wall, and across it, for an opening's centre. */
export const alongWall = (opening: Opening) => (opening.axis === "x" ? opening.center[0] : opening.center[1]);
export const acrossWall = (opening: Opening) => (opening.axis === "x" ? opening.center[1] : opening.center[0]);
