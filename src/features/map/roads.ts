import type { Plot, Vec2 } from "@/core/contracts";
import { type LngLat, lngLatToPlan, normaliseBearing, planToLngLat } from "./geo";
import type { Road } from "./roadList";

type Center = Plot["center"];
interface Nearest { name: string | null; metres: number; point: Vec2; along: Vec2 }
export interface RoadLabel { name: string; position: LngLat; angle: number }

const LABEL_REACH = 58;
/** Further south than this, a name would lie under the map credit when the camera arrives. */
const SOUTH_REACH = 46;
const HALF_TURN = 180, QUARTER_TURN = 90;
const WINDS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const EIGHTH_TURN = 45;

const toDegrees = (radians: number) => (radians * HALF_TURN) / Math.PI;
/** A plan with no size and no turn: metres east and north of the centre. */
const around = (center: Center) => ({ center, width: 0, depth: 0, bearingDeg: 0 });

function nearestOn({ name, line }: Road, center: Center): Nearest {
  const points = line.map((point) => lngLatToPlan(around(center), point));
  let best: Nearest = { name, metres: Infinity, point: points[0], along: [1, 0] };
  points.slice(1).forEach(([bx, by], index) => {
    const [ax, ay] = points[index];
    const along: Vec2 = [bx - ax, by - ay];
    const lengthSquared = along[0] ** 2 + along[1] ** 2;
    if (!lengthSquared) return;
    const share = Math.min(1, Math.max(0, -(ax * along[0] + ay * along[1]) / lengthSquared));
    const point: Vec2 = [ax + along[0] * share, ay + along[1] * share];
    const metres = Math.hypot(...point);
    if (metres < best.metres) best = { name, metres, point, along };
  });
  return best;
}

export function nearestRoad(roads: Road[], center: Center): Nearest | null {
  return roads.map((road) => nearestOn(road, center)).reduce<Nearest | null>((best, next) => (best && best.metres <= next.metres ? best : next), null);
}

/** The compass direction from the nearest road straight into the plot. Null when there is no road. */
export function bearingFromRoad(roads: Road[], center: Center): number | null {
  const road = nearestRoad(roads, center);
  if (!road) return null;
  const square: Vec2 = [-road.along[1], road.along[0]];
  // Of the two directions square to the road, the one that points at the plot.
  const side = square[0] * -road.point[0] + square[1] * -road.point[1] < 0 ? -1 : 1;
  return normaliseBearing(toDegrees(Math.atan2(square[0] * side, square[1] * side)));
}

/** One label per road name, where the road comes closest, turned so it reads along the road. */
export function roadLabels(roads: Road[], center: Center): RoadLabel[] {
  const labels = new Map<string, Nearest>();
  for (const road of roads) {
    const near = nearestOn(road, center);
    if (!near.name || near.metres > LABEL_REACH || near.point[1] < -SOUTH_REACH) continue;
    if (near.metres < (labels.get(near.name)?.metres ?? Infinity)) labels.set(near.name, near);
  }
  return [...labels].map(([name, { point, along }]) => {
    const angle = -toDegrees(Math.atan2(along[1], along[0]));
    const upright = angle > QUARTER_TURN ? angle - HALF_TURN : angle < -QUARTER_TURN ? angle + HALF_TURN : angle;
    return { name, position: planToLngLat(around(center), point), angle: upright };
  });
}

export const windName = (bearing: number): string => WINDS[Math.round(normaliseBearing(bearing) / EIGHTH_TURN) % WINDS.length];
