import type { Plot } from "@/core/contracts";
import { type LngLat, lngLatToPlan, normaliseBearing } from "./geo";
import type { PlotSpot } from "./plotFinder";
import type { Road } from "./roadList";

/** A plot outline from an official layout, with its number if the layout gives one. */
export interface LayoutPlot { number: string | null; outline: LngLat[] }

const METRES_PER_DEGREE = 111_320;
const NUMBER_KEYS = ["plot", "plot_no", "plotno", "plot_number", "number", "no", "name", "id"];
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

const metres = ([lng, lat]: LngLat, [lng0, lat0]: LngLat): [number, number] =>
  [(lng - lng0) * METRES_PER_DEGREE * Math.cos(toRadians(lat0)), (lat - lat0) * METRES_PER_DEGREE];

function ring(points: number[][]): LngLat[] {
  const list = points.map(([lng, lat]): LngLat => [lng, lat]);
  const [first, last] = [list[0], list.at(-1)];
  return first && last && first[0] === last[0] && first[1] === last[1] ? list.slice(0, -1) : list;
}

/** Plot outlines from a GeoJSON layout: each Polygon, or each part of a MultiPolygon, is one plot. */
export function readGeoJson(text: string): LayoutPlot[] {
  const data = JSON.parse(text) as { type?: string; features?: { properties?: Record<string, unknown>; geometry?: { type: string; coordinates: unknown } }[] };
  const features = data.type === "FeatureCollection" ? data.features ?? [] : [data as { properties?: Record<string, unknown>; geometry?: { type: string; coordinates: unknown } }];
  return features.flatMap(({ properties = {}, geometry }) => {
    const key = NUMBER_KEYS.find((k) => properties[k] !== undefined && properties[k] !== null);
    const number = key ? String(properties[key]) : null;
    if (geometry?.type === "Polygon") return [{ number, outline: ring((geometry.coordinates as number[][][])[0]) }];
    if (geometry?.type === "MultiPolygon") return (geometry.coordinates as number[][][][]).map((polygon) => ({ number, outline: ring(polygon[0]) }));
    return [];
  }).filter(({ outline }) => outline.length >= 3);
}

/** Plot outlines from a KML layout, such as one exported from Google Earth: each placemark polygon is one plot. */
export function readKml(text: string): LayoutPlot[] {
  const placemarks = [...text.matchAll(/<Placemark[\s\S]*?<\/Placemark>/g)].map(([block]) => block);
  return placemarks.flatMap((block) => {
    const name = /<name>([\s\S]*?)<\/name>/.exec(block)?.[1]?.trim() ?? null;
    const coordinates = /<outerBoundaryIs>[\s\S]*?<coordinates>([\s\S]*?)<\/coordinates>/.exec(block)?.[1];
    if (!coordinates) return [];
    const points = coordinates.trim().split(/\s+/).map((triple) => triple.split(",").map(Number)).filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat));
    return points.length >= 3 ? [{ number: name, outline: ring(points) }] : [];
  });
}

export function readLayout(text: string, filename: string): LayoutPlot[] {
  return /\.kml$/i.test(filename) ? readKml(text) : readGeoJson(text);
}

/**
 * An official plot as a plot the app can build on: its front is the edge nearest a road (or its
 * shortest edge, if no road is known), its width that edge, its depth the rest of its area.
 */
export function layoutSpot({ number, outline }: LayoutPlot, index: number, roads: Road[]): PlotSpot {
  const origin = outline[0];
  const points = outline.map((point) => metres(point, origin));
  const area = Math.abs(points.reduce((sum, [x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]; return sum + x * ny - nx * y; }, 0)) / 2;
  const centroid: [number, number] = [points.reduce((s, [x]) => s + x, 0) / points.length, points.reduce((s, [, y]) => s + y, 0) / points.length];
  const edges = points.map((a, i) => ({ a, b: points[(i + 1) % points.length], i }));
  const roadLines = roads.map(({ line }) => line.map((point) => metres(point, origin)));
  const toSegment = ([px, py]: number[], [ax, ay]: number[], [bx, by]: number[]) => {
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };
  const toRoads = (point: number[]) => Math.min(...roadLines.flatMap((line) => line.slice(1).map((b, i) => toSegment(point, line[i], b))));
  const edgeScore = ({ a, b }: (typeof edges)[number]) => {
    const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return roadLines.length ? toRoads(middle) : Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  const front = edges.reduce((best, edge) => (edgeScore(edge) < edgeScore(best) ? edge : best));
  const width = Math.hypot(front.b[0] - front.a[0], front.b[1] - front.a[1]);
  const middle = [(front.a[0] + front.b[0]) / 2, (front.a[1] + front.b[1]) / 2];
  // The plan's +y points from the front edge into the plot, towards its middle.
  const bearingDeg = normaliseBearing((Math.atan2(centroid[0] - middle[0], centroid[1] - middle[1]) * 180) / Math.PI);
  const centre: [number, number] = [origin[0] + centroid[0] / (METRES_PER_DEGREE * Math.cos(toRadians(origin[1]))), origin[1] + centroid[1] / METRES_PER_DEGREE];
  const plot: Plot = { center: { lng: centre[0], lat: centre[1] }, width, depth: area / width, bearingDeg };
  return { id: `official-${index}`, plot, road: null, official: true, ...(number ? { number } : {}) };
}

/** Whether a building already stands on an official plot, so it is not offered as vacant. */
export function isBuiltOn(spot: PlotSpot, buildings: LngLat[][]): boolean {
  return buildings.some((outline) => {
    const [x, y] = outline.reduce(([sx, sy], point) => {
      const [px, py] = lngLatToPlan(spot.plot, point);
      return [sx + px / outline.length, sy + py / outline.length];
    }, [0, 0]);
    return x > 0 && x < spot.plot.width && y > 0 && y < spot.plot.depth;
  });
}
