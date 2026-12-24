import { type BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import type { Neighbour } from "@/core/contracts";
import { planToWorld, worldToPlan } from "@/core/geometry";
import { FACADE_STOREY } from "../materials/proceduralTextures";
import { QuadBuffer } from "./quadBuffer";

/** Flat roofs with a low parapet, like most houses on small city plots. Our assumption. */
const PARAPET = 0.9;

export interface NeighbourMeshes { walls: BufferGeometry; roofs: BufferGeometry }

export const neighbourHeight = (neighbour: Neighbour) => neighbour.floors * FACADE_STOREY;

/** Footprint corners in counter-clockwise order, so every wall faces outwards. */
function counterClockwise(footprint: [number, number][]): [number, number][] {
  const area = footprint.reduce((sum, [x, y], i) => {
    const [nx, ny] = footprint[(i + 1) % footprint.length];
    return sum + (x * ny - nx * y);
  }, 0);
  return area >= 0 ? footprint : [...footprint].reverse();
}

/**
 * Every neighbour as a block: facade walls with windows, and a flat roof. Two draw calls in all.
 * `roofUv`, when given, maps a plan point to the satellite photo, so each roof shows its real rooftop.
 */
export function buildNeighbourMeshes(neighbours: Neighbour[], roofUv?: (point: [number, number]) => [number, number]): NeighbourMeshes {
  const walls = new QuadBuffer();
  const roofs = new QuadBuffer();
  for (const neighbour of neighbours) {
    const points = counterClockwise(neighbour.footprint as [number, number][]);
    const height = neighbourHeight(neighbour);
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      // With corners counter-clockwise, a wall from each corner to the next faces outwards.
      const start = planToWorld([x, y, 0]);
      const end = planToWorld([nx, ny, 0]);
      walls.addRect(start, [end[0] - start[0], 0, end[2] - start[2]], [0, height + PARAPET, 0]);
    });
    const triangles = ShapeUtils.triangulateShape(points.map(([x, y]) => new Vector2(x, y)), []);
    for (const [a, b, c] of triangles) {
      const [pa, pb, pc] = [a, b, c].map((i) => planToWorld([points[i][0], points[i][1], height]));
      roofs.addTriangle(pa, pb, pc, true);
    }
  }
  const roofGeometry = roofs.toGeometry();
  if (roofUv) {
    const corners = roofGeometry.getAttribute("position");
    const uvs = Array.from({ length: corners.count }, (_, i) => {
      const [x, y] = worldToPlan([corners.getX(i), corners.getY(i), corners.getZ(i)]);
      return roofUv([x, y]);
    }).flat();
    roofGeometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  }
  return { walls: walls.toGeometry(), roofs: roofGeometry };
}
