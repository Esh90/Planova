import type { Plot, Vec2 } from "@/core/contracts";
import { type LngLat, lngLatToPlan, planToLngLat } from "./geo";
import { type PublicLand, groundAround, statusAt } from "./landCheck";
import type { Road } from "./roadList";

/** A plot that can be bought and built on: where it is, which road it faces, and whether it is official. */
/** `area` is the sector or society the plot is in, when known. */
export interface PlotSpot { id: string; plot: Plot; road: string | null; official: boolean; number?: string; area?: string }

/** The land around a place; `reach` is how far around it the buildings are known, in metres. */
export interface LandData { buildings: LngLat[][]; roads: Road[]; publicLand: PublicLand[]; residential: LngLat[][]; reach: number }

/**
 * Plots are offered only well inside the area whose buildings are known, so none sits on a house the
 * data hasn't reached. This many metres are kept back from its edge, and this many plots are offered.
 */
const EDGE_MARGIN = 15;
const MOST_SPOTS = 40;
/** A plot's front stands back this far from the road's edge: the footpath and verge, in metres. */
const SETBACK = 1.2;
/** Neighbouring plots along a road are this far apart, for the boundary walls between them. */
const GAP = 0.3;
/** Width of a road with no width known, in metres. */
const DEFAULT_HALF_WIDTH = 3;
const METRES_PER_DEGREE = 111_320;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

function metres([lng, lat]: LngLat, [lng0, lat0]: LngLat): Vec2 {
  return [(lng - lng0) * METRES_PER_DEGREE * Math.cos(toRadians(lat0)), (lat - lat0) * METRES_PER_DEGREE];
}

function inside(outline: LngLat[], [x, y]: LngLat): boolean {
  let hit = false;
  outline.forEach(([x1, y1], i) => {
    const [x2, y2] = outline[(i + 1) % outline.length];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  });
  return hit;
}

/** True when every corner of the plot lies in a residential area, or when none are mapped here. */
function residentialOk(plot: Plot, residential: LngLat[][]): boolean {
  if (residential.length === 0) return true;
  const corners: Vec2[] = [[0, 0], [plot.width, 0], [plot.width, plot.depth], [0, plot.depth]];
  return corners.every((corner) => residential.some((area) => inside(area, planToLngLat(plot, corner))));
}

/**
 * Vacant plots of one size near a place, the way plots are laid out in a real street: side by side
 * along each road, facing it, set back past its edge. A spot is kept only if it stands on open land
 * in a residential area, clear of buildings, roads and public land. Nearest first.
 */
export function findPlots(near: LngLat, size: { width: number; depth: number }, land: LandData): PlotSpot[] {
  const obstacles = [...land.buildings, ...land.publicLand.map(({ outline }) => outline)];
  const spots: (PlotSpot & { distance: number })[] = [];
  const REACH = Math.max(0, land.reach - EDGE_MARGIN);
  land.roads.forEach((road, r) => {
    if (road.line.every((point) => Math.hypot(...metres(point, near)) > REACH)) return;
    const halfWidth = road.halfWidth ?? DEFAULT_HALF_WIDTH;
    for (let i = 1; i < road.line.length; i++) {
      const [a, b] = [road.line[i - 1], road.line[i]];
      const [ex, ny] = metres(b, a);
      const length = Math.hypot(ex, ny);
      if (length < size.width) continue;
      const along = toDegrees(Math.atan2(ex, ny));
      for (const side of [-1, 1] as const) {
        // The plan's +y points from the road into the plot; +x then runs along the road one way or the other.
        const bearingDeg = (along + side * 90 + 360) % 360;
        const direction = side === -1 ? 1 : -1;
        const frame = { center: { lng: a[0], lat: a[1] }, width: 0, depth: 0, bearingDeg };
        const first = planToLngLat(frame, [direction * size.width / 2, halfWidth + SETBACK + size.depth / 2]);
        const reference: Plot = { center: { lng: first[0], lat: first[1] }, width: size.width, depth: size.depth, bearingDeg };
        const ground = groundAround(reference, obstacles, land.roads);
        for (let s = 0, k = 0; s + size.width <= length; s += size.width + GAP, k++) {
          if (statusAt(ground, reference, direction * s, 0) !== "free") continue;
          const [lng, lat] = planToLngLat(reference, [size.width / 2 + direction * s, size.depth / 2]);
          const plot: Plot = { center: { lng, lat }, width: size.width, depth: size.depth, bearingDeg };
          if (!residentialOk(plot, land.residential)) continue;
          const distance = Math.hypot(...metres([lng, lat], near));
          // The whole plot, not just its middle, must lie inside the known area.
          if (distance + Math.hypot(size.width, size.depth) / 2 > REACH) continue;
          spots.push({ id: `${r}-${i}-${side}-${k}`, plot, road: road.name, official: false, distance });
        }
      }
    }
  });
  // Plots found from two roads at a corner can overlap; the nearer one stays.
  spots.sort((x, y) => x.distance - y.distance);
  const kept: typeof spots = [];
  for (const spot of spots) {
    const clash = kept.some((other) => {
      const [dx, dy] = lngLatToPlan(other.plot, [spot.plot.center.lng, spot.plot.center.lat]);
      return Math.abs(dx - other.plot.width / 2) < (other.plot.width + spot.plot.width) / 2 && Math.abs(dy - other.plot.depth / 2) < (other.plot.depth + spot.plot.depth) / 2;
    });
    if (!clash) kept.push(spot);
    if (kept.length === MOST_SPOTS) break;
  }
  return kept.map(({ distance: _distance, ...spot }) => spot);
}
