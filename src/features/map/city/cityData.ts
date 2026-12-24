import type { Plot } from "@/core/contracts";
import type { LngLat } from "../geo";
import type { PlotSpot } from "../plotFinder";
import { PLOT_PRESETS } from "../plotSizes";

/**
 * The vacant plots of all Islamabad, worked out ahead of time by scripts/data/islamabad from
 * OpenStreetMap and Microsoft's satellite building outlines. Served as static files.
 */
export const OUT_DIR = "public/data/islamabad";
export const PLOTS_FILE = "plots.json";
export const LAND_FILE = "landuse.json";
export const BOUNDARY_FILE = "boundary.json";
const URL_BASE = "/data/islamabad";
export const LAND_URL = `${URL_BASE}/${LAND_FILE}`;

/** One plot: longitude, latitude, bearing into the plot in degrees, then its street and area as indexes into the name lists, or -1. */
export type CityPlotRow = [lng: number, lat: number, bearingDeg: number, road: number, area: number];
export type PresetId = (typeof PLOT_PRESETS)[number]["id"];

export interface CityData {
  /** Vacant plots by standard size. */
  sizes: Partial<Record<PresetId, CityPlotRow[]>>;
  roads: string[];
  areas: string[];
  sources: string[];
}

export interface City { data: CityData; boundary: LngLat[][] }

let loading: Promise<City> | null = null;

/** Loads the Islamabad plots and boundary once; later calls share the same answer. */
export function loadCity(): Promise<City> {
  loading ??= Promise.all([
    fetch(`${URL_BASE}/${PLOTS_FILE}`).then((response) => { if (!response.ok) throw new Error(`Islamabad plots: ${response.status}`); return response.json() as Promise<CityData>; }),
    fetch(`${URL_BASE}/${BOUNDARY_FILE}`).then((response) => { if (!response.ok) throw new Error(`Islamabad boundary: ${response.status}`); return response.json() as Promise<GeoJSON.Feature<GeoJSON.MultiPolygon>>; }),
  ]).then(([data, boundary]) => ({ data, boundary: boundary.geometry.coordinates.map(([ring]) => ring as LngLat[]) }));
  // A failed load may be tried again later, such as after the connection comes back.
  loading.catch(() => { loading = null; });
  return loading;
}

function inside(outline: LngLat[], [x, y]: LngLat): boolean {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [x1, y1] = outline[i], [x2, y2] = outline[j];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
}

export const inCity = (city: City, point: LngLat): boolean => city.boundary.some((ring) => inside(ring, point));

/** The standard size that matches a plot size, if it is one. */
export const presetOf = (size: { width: number; depth: number }): PresetId | null =>
  PLOT_PRESETS.find(({ width, depth }) => Math.abs(width - size.width) < 0.01 && Math.abs(depth - size.depth) < 0.01)?.id ?? null;

const CITY_ID = "city-";
export const cityPlotId = (preset: PresetId, index: number) => `${CITY_ID}${preset}-${index}`;
export const isCitySpot = ({ id }: PlotSpot) => id.startsWith(CITY_ID);
/** Islamabad plots this close to the place looked at are listed and drawn as plots. */
export const CITY_NEAR_METRES = 250;

/** A row of the data as a plot on offer. */
export function citySpot(city: City, preset: PresetId, index: number): PlotSpot | null {
  const row = city.data.sizes[preset]?.[index];
  const size = PLOT_PRESETS.find(({ id }) => id === preset);
  if (!row || !size) return null;
  const [lng, lat, bearingDeg, road, area] = row;
  const plot: Plot = { center: { lng, lat }, width: size.width, depth: size.depth, bearingDeg };
  return { id: cityPlotId(preset, index), plot, road: city.data.roads[road] ?? null, official: false, area: city.data.areas[area] ?? undefined };
}

/** Every plot of one size as map points, for the clustered markers. */
export function cityPoints(city: City, preset: PresetId): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: (city.data.sizes[preset] ?? []).map(([lng, lat], index) => ({ type: "Feature", id: index, properties: { index }, geometry: { type: "Point", coordinates: [lng, lat] } })),
  };
}

const METRES_PER_DEGREE = 111_320;

/** The plots of one size within some metres of a place, nearest first, as plots on offer. */
export function citySpotsNear(city: City, preset: PresetId, [lng0, lat0]: LngLat, metres: number, most: number): PlotSpot[] {
  const scale = Math.cos((lat0 * Math.PI) / 180);
  const near = (city.data.sizes[preset] ?? []).flatMap(([lng, lat], index) => {
    const distance = Math.hypot((lng - lng0) * METRES_PER_DEGREE * scale, (lat - lat0) * METRES_PER_DEGREE);
    return distance <= metres ? [{ index, distance }] : [];
  });
  near.sort((a, b) => a.distance - b.distance);
  return near.slice(0, most).flatMap(({ index }) => citySpot(city, preset, index) ?? []);
}

/**
 * The buildings, roads and land around each place in Islamabad, in tiles of 0.01° (about 1 km), so the
 * server can answer without asking OpenStreetMap live. Read by src/server/islamabad.
 */
export const TILES_DIR = "tiles";
export const TILE_DEGREES = 0.01;
export const tileName = (column: number, row: number) => `${column}_${row}`;
/** Areas too big for a tile, such as whole sectors and the national park. */
export const BIG_AREAS_FILE = "areas-big.json.gz";
/** Land that a house can't go on, with what it is in words; or, with no kind, land mapped for homes. */
export interface CityArea { id: string; kind: string | null; outline: LngLat[] }
export interface CityTile {
  buildings: { outline: LngLat[]; floors?: number }[];
  roads: { name: string | null; line: LngLat[]; halfWidth?: number; minor?: boolean }[];
  areas: CityArea[];
}
