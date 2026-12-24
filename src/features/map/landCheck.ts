import type { Plot, Vec2 } from "@/core/contracts";
import { type LngLat, lngLatToPlan, planToLngLat } from "./geo";
import type { Road } from "./roadList";

/**
 * Whether a plot can go where it is: on open land, not on a building or a road. Buildings come from
 * OpenStreetMap outlines; where none are mapped the land can't be checked, and the app says so.
 */
export type LandStatus = "free" | "building" | "road" | "public" | "unknown" | "unchecked";

/** Land that is not for houses, such as a park or a helipad, with what it is in words. */
export interface PublicLand { kind: string; outline: LngLat[] }

/** Public land covering more than this share of the plot rules it out. */
const PUBLIC_SHARE = 0.1;

/** A building covering more than this share of the plot, or with a corner inside it, is in the way. */
const BUILDING_SHARE = 0.03;
/** A road's centre line closer than this to the plot runs over it, when its width is unknown. */
const ROAD_CLEAR = 2;
/** Mapped centre lines are a little out; a road edge may overlap the plot's front by this much. */
const ROAD_SLACK = 0.5;
/** Corners just inside the plot's edge are a shared wall, not a building on the plot. */
const EDGE = 0.3;
const SAMPLES = 8;
/** The nearest free spot is looked for in rings this far apart, out to this far. */
const RING_STEP = 2;
const SEARCH_REACH = 60;

interface Box { minX: number; minY: number; maxX: number; maxY: number }
const boxOf = (points: Vec2[]): Box => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

function contains(outline: Vec2[], [x, y]: Vec2): boolean {
  let inside = false;
  outline.forEach(([x1, y1], i) => {
    const [x2, y2] = outline[(i + 1) % outline.length];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  });
  return inside;
}

/** Distance from a segment to the rectangle 0..w by 0..d; 0 if it crosses it. */
function segmentToRect([ax, ay]: Vec2, [bx, by]: Vec2, w: number, d: number): number {
  let best = Infinity;
  const steps = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.5));
  for (let i = 0; i <= steps; i++) {
    const [x, y] = [ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps];
    best = Math.min(best, Math.hypot(Math.max(-x, 0, x - w), Math.max(-y, 0, y - d)));
  }
  return best;
}

/** Buildings and roads in the plot's own plan metres, so many positions can be tried quickly. */
export interface Ground { buildings: { outline: Vec2[]; box: Box }[]; roads: { line: Vec2[]; clear: number }[] }

export function groundAround(plot: Plot, buildings: LngLat[][], roads: Road[]): Ground {
  return {
    buildings: buildings.map((outline) => {
      const points = outline.map((point) => lngLatToPlan(plot, point));
      return { outline: points, box: boxOf(points) };
    }),
    roads: roads.map(({ line, halfWidth }) => ({
      line: line.map((point) => lngLatToPlan(plot, point)),
      clear: halfWidth ? Math.max(ROAD_CLEAR, halfWidth - ROAD_SLACK) : ROAD_CLEAR,
    })),
  };
}

/** What stands on a plot moved by (dx, dy) metres in its own directions. */
export function statusAt(ground: Ground, plot: Plot, dx: number, dy: number): Exclude<LandStatus, "unknown"> {
  const { width: w, depth: d } = plot;
  for (const { outline, box } of ground.buildings) {
    if (box.maxX - dx < EDGE || box.minX - dx > w - EDGE || box.maxY - dy < EDGE || box.minY - dy > d - EDGE) continue;
    const moved = outline.map(([x, y]): Vec2 => [x - dx, y - dy]);
    if (moved.some(([x, y]) => x > EDGE && x < w - EDGE && y > EDGE && y < d - EDGE)) return "building";
    let covered = 0;
    for (let i = 0; i < SAMPLES; i++) for (let j = 0; j < SAMPLES; j++) {
      if (contains(moved, [((i + 0.5) / SAMPLES) * w, ((j + 0.5) / SAMPLES) * d])) covered++;
    }
    if (covered / SAMPLES ** 2 > BUILDING_SHARE) return "building";
  }
  for (const { line, clear } of ground.roads) {
    for (let i = 1; i < line.length; i++) {
      const a: Vec2 = [line[i - 1][0] - dx, line[i - 1][1] - dy], b: Vec2 = [line[i][0] - dx, line[i][1] - dy];
      if (segmentToRect(a, b, w, d) < clear) return "road";
    }
  }
  return "free";
}

/** Whether this plot stands on open land. Without any mapped buildings, the land can't be checked. */
export function landStatus(plot: Plot, buildings: LngLat[][], roads: Road[]): LandStatus {
  if (buildings.length === 0) return "unknown";
  return statusAt(groundAround(plot, buildings, roads), plot, 0, 0);
}

/** What public land the plot stands on, such as "sports ground", or null if none. */
export function publicLandAt(plot: Plot, publicLand: PublicLand[]): string | null {
  for (const { kind, outline } of publicLand) {
    const points = outline.map((point) => lngLatToPlan(plot, point));
    let covered = 0;
    for (let i = 0; i < SAMPLES; i++) for (let j = 0; j < SAMPLES; j++) {
      if (contains(points, [((i + 0.5) / SAMPLES) * plot.width, ((j + 0.5) / SAMPLES) * plot.depth])) covered++;
    }
    const corners = points.some(([x, y]) => x > EDGE && x < plot.width - EDGE && y > EDGE && y < plot.depth - EDGE);
    if (covered / SAMPLES ** 2 > PUBLIC_SHARE || corners) return kind;
  }
  return null;
}

/**
 * The nearest spot where the plot fits on open land, keeping its size and direction, or null within
 * 60 m. Public land counts as taken, like a building.
 */
export function nearestFreeSpot(plot: Plot, buildings: LngLat[][], roads: Road[], publicLand: PublicLand[] = []): Plot | null {
  const ground = groundAround(plot, [...buildings, ...publicLand.map(({ outline }) => outline)], roads);
  for (let radius = RING_STEP; radius <= SEARCH_REACH; radius += RING_STEP) {
    const count = Math.max(8, Math.round((2 * Math.PI * radius) / RING_STEP));
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * 2 * Math.PI;
      const [dx, dy] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
      if (statusAt(ground, plot, dx, dy) !== "free") continue;
      const [lng, lat] = planToLngLat(plot, [plot.width / 2 + dx, plot.depth / 2 + dy]);
      return { ...plot, center: { lng, lat } };
    }
  }
  return null;
}
