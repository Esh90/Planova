import type { Neighbour, Plot, Vec2 } from "@/core/contracts";
import { lngLatToPlan } from "@/features/map/geo";
import type { MappedBuilding } from "./types";

const TYPICAL_FLOORS = 2;
const MAX_FLOORS = 5;
const MAX_NEIGHBOURS = 40;
const MAX_DISTANCE = 45;
/** A building covering more than this share of the plot is the one being replaced. */
const REPLACED_SHARE = 0.1;
const SAMPLES = 8;

function contains(outline: Vec2[], [x, y]: Vec2): boolean {
  let inside = false;
  outline.forEach(([x1, y1], i) => {
    const [x2, y2] = outline[(i + 1) % outline.length];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  });
  return inside;
}

function shareOfPlotCovered(footprint: Vec2[], { width, depth }: Plot): number {
  let covered = 0;
  for (let i = 0; i < SAMPLES; i++) {
    for (let j = 0; j < SAMPLES; j++) {
      if (contains(footprint, [((i + 0.5) / SAMPLES) * width, ((j + 0.5) / SAMPLES) * depth])) covered++;
    }
  }
  return covered / SAMPLES ** 2;
}

const middleOf = (points: Vec2[]): Vec2 => [
  points.reduce((sum, [x]) => sum + x, 0) / points.length, points.reduce((sum, [, y]) => sum + y, 0) / points.length,
];

function distanceTo(footprint: Vec2[], { width, depth }: Plot): number {
  return Math.min(...footprint.map(([x, y]) => Math.hypot(Math.max(-x, 0, x - width), Math.max(-y, 0, y - depth))));
}

/** Turns mapped buildings into neighbours in plan coordinates, nearest first. */
export function toNeighbours(buildings: MappedBuilding[], plot: Plot): Neighbour[] {
  return buildings
    .map(({ id, outline, floors }): Neighbour => ({
      id, footprint: outline.map((point) => lngLatToPlan(plot, point)),
      floors: Math.min(floors ?? TYPICAL_FLOORS, MAX_FLOORS), floorsSource: floors ? "osm" : "estimated",
    }))
    .filter(({ footprint }) => {
      const [x, y] = middleOf(footprint);
      const standsOnPlot = x > 0 && x < plot.width && y > 0 && y < plot.depth;
      return !standsOnPlot && shareOfPlotCovered(footprint, plot) <= REPLACED_SHARE && distanceTo(footprint, plot) <= MAX_DISTANCE;
    })
    .sort((a, b) => distanceTo(a.footprint, plot) - distanceTo(b.footprint, plot))
    .slice(0, MAX_NEIGHBOURS);
}
