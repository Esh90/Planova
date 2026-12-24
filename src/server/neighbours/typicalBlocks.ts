import type { Neighbour, Plot } from "@/core/contracts";

const ROAD_WIDTH = 9;
const FRONT_YARD = 4;
const GAP = 0.05;
const TYPICAL_FLOORS = 2;

/** Four ordinary houses around the plot, for places without mapped buildings. The user can edit or remove them. */
export function typicalBlocks({ width, depth }: Plot): Neighbour[] {
  const houseDepth = depth - FRONT_YARD;
  const block = (id: string, x: number, y: number): Neighbour => ({
    id: `typical-${id}`, floors: TYPICAL_FLOORS, floorsSource: "estimated",
    footprint: [[x, y], [x + width, y], [x + width, y + houseDepth], [x, y + houseDepth]],
  });
  return [
    block("left", -width - GAP, FRONT_YARD), block("right", width + GAP, FRONT_YARD),
    block("behind", 0, depth + GAP), block("across", 0, -ROAD_WIDTH - FRONT_YARD - houseDepth),
  ];
}
