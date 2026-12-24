import { getPosition, getTimes } from "suncalc";
import type { Neighbour, Plot, Vec2 } from "@/core/contracts";

export const STOREY_HEIGHT = 3.2;
/** Near sunrise shadows are endless, so they stop here. */
const LONGEST_SHADOW = 80;
const LOWEST_SUN_DEG = 1;
const GRID = 12;

export interface Sun { altitude: number; azimuth: number }
type Place = Plot["center"];

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** The seasons people ask about: the highest and the lowest sun of the year. */
export const SEASONS = [
  { id: "today", label: "Today" }, { id: "june", label: "21 June" }, { id: "december", label: "21 Dec" },
] as const;
export type Season = (typeof SEASONS)[number]["id"];

const MONTHS: Record<Exclude<Season, "today">, number> = { june: 5, december: 11 };
const SOLSTICE_DAY = 21, NOON_UTC = 7;

export const seasonDate = (season: Season, today: Date): Date =>
  season === "today" ? today : new Date(Date.UTC(today.getUTCFullYear(), MONTHS[season], SOLSTICE_DAY, NOON_UTC));

/** The moment a share (0 to 1) of the way from sunrise to sunset. */
export function momentOfDay(date: Date, { lat, lng }: Place, share: number): Date {
  const { sunrise, sunset, solarNoon } = getTimes(date, lat, lng);
  if (!sunrise || !sunset) return solarNoon;
  return new Date(sunrise.getTime() + (sunset.getTime() - sunrise.getTime()) * share);
}

export const sunAt = (moment: Date, { lat, lng }: Place): Sun => getPosition(moment, lat, lng);

const cross = (o: Vec2, a: Vec2, b: Vec2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function hull(points: Vec2[]): Vec2[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const chain = (list: Vec2[]) => {
    const kept: Vec2[] = [];
    for (const point of list) {
      while (kept.length > 1 && cross(kept[kept.length - 2], kept[kept.length - 1], point) <= 0) kept.pop();
      kept.push(point);
    }
    return kept.slice(0, -1);
  };
  return [...chain(sorted), ...chain(sorted.reverse())];
}

/** The ground a building shades, in plan metres. Null when the sun is down. */
export function shadowOf({ footprint, floors }: Pick<Neighbour, "footprint" | "floors">, sun: Sun, bearingDeg: number): Vec2[] | null {
  if (sun.altitude < LOWEST_SUN_DEG) return null;
  const length = Math.min(LONGEST_SHADOW, (floors * STOREY_HEIGHT) / Math.tan(toRadians(sun.altitude)));
  // Shadows point away from the sun. The plan's y axis points along the plot's compass direction.
  const angle = toRadians(sun.azimuth + 180 - bearingDeg);
  const shift: Vec2 = [Math.sin(angle) * length, Math.cos(angle) * length];
  return hull([...footprint, ...footprint.map(([x, y]): Vec2 => [x + shift[0], y + shift[1]])]);
}

const contains = (convex: Vec2[], point: Vec2) => convex.every((corner, index) => cross(corner, convex[(index + 1) % convex.length], point) >= 0);

/** The part of a shadow that lies on the plot, cut along its four sides. */
export function shadeOnPlot(shadow: Vec2[], { width, depth }: Pick<Plot, "width" | "depth">): Vec2[] {
  const sides: ((point: Vec2) => number)[] = [([x]) => x, ([x]) => width - x, ([, y]) => y, ([, y]) => depth - y];
  return sides.reduce((shape, inside) => shape.flatMap((point, index): Vec2[] => {
    const before = shape[(index + shape.length - 1) % shape.length];
    const here = inside(point), there = inside(before);
    if (here >= 0 === there >= 0) return here >= 0 ? [point] : [];
    const share = there / (there - here);
    const crossing: Vec2 = [before[0] + (point[0] - before[0]) * share, before[1] + (point[1] - before[1]) * share];
    return here >= 0 ? [crossing, point] : [crossing];
  }), shadow);
}

/** How much of the plot (0 to 1) lies in the shade. */
export function shadedShare({ width, depth }: Pick<Plot, "width" | "depth">, shadows: Vec2[][]): number {
  let shaded = 0;
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
    const point: Vec2 = [((i + 0.5) / GRID) * width, ((j + 0.5) / GRID) * depth];
    if (shadows.some((shadow) => contains(shadow, point))) shaded++;
  }
  return shaded / GRID ** 2;
}

const PAKISTAN = { west: 60, east: 78, south: 23, north: 37.5, zone: "Asia/Karachi" };

/** Clock time at the plot. Outside Pakistan it falls back to the visitor's own clock. */
export function clockAt(moment: Date, { lat, lng }: Place): string {
  const local = lng > PAKISTAN.west && lng < PAKISTAN.east && lat > PAKISTAN.south && lat < PAKISTAN.north;
  return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: local ? PAKISTAN.zone : undefined }).format(moment);
}
