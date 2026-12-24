import type { Plot, Vec2 } from "@/core/contracts";

/** Pure conversions between plan metres and the map. Flat-earth maths is accurate to millimetres at plot scale. */
export type LngLat = [lng: number, lat: number];

const METRES_PER_DEGREE_LAT = 111_320;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const metresPerDegreeLng = (lat: number) => METRES_PER_DEGREE_LAT * Math.cos(toRadians(lat));

type PlacedPlot = Pick<Plot, "center" | "width" | "depth" | "bearingDeg">;

export function planToLngLat(plot: PlacedPlot, [x, y]: Vec2): LngLat {
  const right = x - plot.width / 2, into = y - plot.depth / 2;
  const angle = toRadians(plot.bearingDeg);
  const east = right * Math.cos(angle) + into * Math.sin(angle);
  const north = into * Math.cos(angle) - right * Math.sin(angle);
  return [plot.center.lng + east / metresPerDegreeLng(plot.center.lat), plot.center.lat + north / METRES_PER_DEGREE_LAT];
}

export function lngLatToPlan(plot: PlacedPlot, [lng, lat]: LngLat): Vec2 {
  const east = (lng - plot.center.lng) * metresPerDegreeLng(plot.center.lat);
  const north = (lat - plot.center.lat) * METRES_PER_DEGREE_LAT;
  const angle = toRadians(plot.bearingDeg);
  return [
    east * Math.cos(angle) - north * Math.sin(angle) + plot.width / 2,
    east * Math.sin(angle) + north * Math.cos(angle) + plot.depth / 2,
  ];
}

/** Front-left, front-right, back-right, back-left. */
export function plotCorners({ width, depth }: Pick<Plot, "width" | "depth">): Vec2[] {
  return [[0, 0], [width, 0], [width, depth], [0, depth]];
}

export const normaliseBearing = (degrees: number): number => ((Math.round(degrees) % 360) + 360) % 360;
