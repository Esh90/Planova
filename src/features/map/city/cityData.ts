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

export interface City { data: CityData; boundary: LngLat[][]; places: CityPlace[] }

let loading: Promise<City> | null = null;

/** Loads the Islamabad plots and boundary once; later calls share the same answer. */
export function loadCity(): Promise<City> {
  loading ??= Promise.all([
    fetch(`${URL_BASE}/${PLOTS_FILE}`).then((response) => { if (!response.ok) throw new Error(`Islamabad plots: ${response.status}`); return response.json() as Promise<CityData>; }),
    fetch(`${URL_BASE}/${BOUNDARY_FILE}`).then((response) => { if (!response.ok) throw new Error(`Islamabad boundary: ${response.status}`); return response.json() as Promise<GeoJSON.Feature<GeoJSON.MultiPolygon>>; }),
    fetch(`${URL_BASE}/${PLACES_FILE}`).then((response) => { if (!response.ok) throw new Error(`Islamabad places: ${response.status}`); return response.json() as Promise<CityPlace[]>; }),
  ]).then(([data, boundary, places]) => ({ data, boundary: boundary.geometry.coordinates.map(([ring]) => ring as LngLat[]), places }));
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

/** Named sectors, sub-sectors and societies with their outlines, for the boundary of a searched place. */
export const PLACES_FILE = "places.json";
export interface CityPlace { name: string; outlines: LngLat[][] }

/** "Sector F 7", "f-7" and "F7" all read as "f7". */
const normal = (name: string) => name.toLowerCase().replace(/^sector\s+/, "").replace(/[\s‐-―-]/g, "");
const boxArea = (outlines: LngLat[][]) => {
  const points = outlines.flat();
  return (Math.max(...points.map(([x]) => x)) - Math.min(...points.map(([x]) => x))) * (Math.max(...points.map(([, y]) => y)) - Math.min(...points.map(([, y]) => y)));
};

/**
 * The sector, sub-sector or society someone searched for. `exact` when the name matches, so the map
 * shows all of it; otherwise the smallest one the place lies in, outlined for context only.
 */
export function findPlace(city: City, name: string | undefined, point: LngLat): { place: CityPlace; exact: boolean } | null {
  const wanted = name ? normal(name) : "";
  const named = wanted ? city.places.find((place) => normal(place.name) === wanted) : undefined;
  if (named) return { place: named, exact: true };
  const around = city.places.filter((place) => place.outlines.some((ring) => inside(ring, point)));
  around.sort((a, b) => boxArea(a.outlines) - boxArea(b.outlines));
  return around[0] ? { place: around[0], exact: false } : null;
}

/** The corners of the box around a place: west, south, east, north. */
export function boundsOf(place: CityPlace): [number, number, number, number] {
  const points = place.outlines.flat();
  return [Math.min(...points.map(([x]) => x)), Math.min(...points.map(([, y]) => y)), Math.max(...points.map(([x]) => x)), Math.max(...points.map(([, y]) => y))];
}

/** Every plot of one size inside a place, as plots on offer, up to a number. */
export function citySpotsIn(city: City, preset: PresetId, place: CityPlace, most: number): PlotSpot[] {
  const [west, south, east, north] = boundsOf(place);
  return (city.data.sizes[preset] ?? []).flatMap(([lng, lat], index) => (lng >= west && lng <= east && lat >= south && lat <= north
    && place.outlines.some((ring) => inside(ring, [lng, lat])) ? [index] : []))
    .slice(0, most).flatMap((index) => citySpot(city, preset, index) ?? []);
}

/** A CDA sector or sub-sector name, such as "F-7" or "G-11/2". */
const SECTOR_NAME = /^[A-I]-\d{1,2}(\/\d)?$/i;
const MOST_LOCAL = 6;

/**
 * Islamabad's sectors, sub-sectors and societies that match what has been typed, from the data saved
 * with the app, so suggestions appear at once and work when the online place search is down.
 * Names that start with the typed words come first.
 */
export function suggestCityPlaces(city: City, query: string): { name: string; context: string; kind: string; position: LngLat }[] {
  const wanted = normal(query.replace(/,?\s*islamabad\s*$/i, ""));
  if (wanted.length < 2) return [];
  const scored = city.places.flatMap((place) => {
    const name = normal(place.name);
    const at = name.indexOf(wanted);
    return at < 0 ? [] : [{ place, score: (name === wanted ? 0 : at === 0 ? 1 : 2) * 1000 + name.length }];
  });
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, MOST_LOCAL).map(({ place }) => {
    const [west, south, east, north] = boundsOf(place);
    return { name: place.name, context: "Islamabad", kind: SECTOR_NAME.test(place.name) ? "Sector" : "Society", position: [(west + east) / 2, (south + north) / 2] as LngLat };
  });
}
