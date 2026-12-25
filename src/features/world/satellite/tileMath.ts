import type { Plot } from "@/core/contracts";

/** Web Mercator tiles are 256 pixels; one pixel at zoom 0 covers this many metres at the equator. */
export const TILE_SIZE = 256;
const METRES_PER_PIXEL_AT_ZOOM_0 = 156543.03392;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Global pixel position of a point at a zoom level. */
export function globalPixel(lat: number, lng: number, zoom: number): [number, number] {
  const scale = TILE_SIZE * 2 ** zoom;
  const sinLat = Math.sin(toRadians(lat));
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return [x, y];
}

export const metresPerPixel = (lat: number, zoom: number) => (METRES_PER_PIXEL_AT_ZOOM_0 * Math.cos(toRadians(lat))) / 2 ** zoom;

/**
 * A plan point as metres east and north of the plot's centre. The plan's y axis points along the
 * plot's bearing, from the road into the plot.
 */
export function planToEastNorth(plot: Plot, [x, y]: readonly [number, number]): [number, number] {
  const [dx, dy] = [x - plot.width / 2, y - plot.depth / 2];
  const b = toRadians(plot.bearingDeg);
  return [dx * Math.cos(b) + dy * Math.sin(b), -dx * Math.sin(b) + dy * Math.cos(b)];
}
