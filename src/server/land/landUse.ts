import { z } from "zod";
import type { LngLat } from "@/features/map/geo";
import { isResidential, kindOf } from "@/features/map/landKinds";
import { askOverpass } from "@/server/overpass";

/** Land that is not for building a house on, with what it is in plain words. */
export interface PublicLand { kind: string; outline: LngLat[] }
/** What the map says about land use around a point: where houses may go, and where they may not. */
export interface LandUse { publicLand: PublicLand[]; residential: LngLat[][] }

const TIMEOUT_MS = 9000;
const RADIUS_METRES = 160;
const GRID_DECIMALS = 4;
/** A helipad or other mapped point is taken to cover a square this many degrees across: about 20 m. */
const POINT_HALF = 0.0001;
/** Marks a residential area among the others while they are read. */
const RESIDENTIAL = "residential";
/** The tag keys that say what land is used for. */
const KEYS = ["leisure", "aeroway", "landuse", "amenity", "natural", "military", "office"];

const Response = z.object({
  remark: z.string().optional(),
  elements: z.array(z.object({
    type: z.string(),
    tags: z.record(z.string(), z.string()).default({}),
    geometry: z.array(z.object({ lat: z.number(), lon: z.number() }).nullable()).optional(),
    bounds: z.object({ minlat: z.number(), minlon: z.number(), maxlat: z.number(), maxlon: z.number() }).optional(),
    lat: z.number().optional(), lon: z.number().optional(),
  })),
});

/** Residential areas, and the public and non-residential land, around a point, from OpenStreetMap. */
export async function landUseNear({ lat, lng }: { lat: number; lng: number }): Promise<LandUse> {
  const point = `${lat.toFixed(GRID_DECIMALS)},${lng.toFixed(GRID_DECIMALS)}`;
  const near = `around:${RADIUS_METRES},${point}`;
  // Plain key filters are indexed and cheap. Areas the plot stands inside come whatever their size;
  // big multi-part areas such as campuses come as their bounding box only, which is light.
  const ways = KEYS.flatMap((key) => [`way(pivot.inside)[${key}];`, `way(${near})[${key}];`]).join("");
  const relations = ["leisure", "landuse", "amenity"].map((key) => `relation(pivot.inside)[${key}];`).join("");
  const query = `[out:json][timeout:8];is_in(${point})->.inside;(${ways}node(${near})[aeroway=helipad];);out geom;(${relations});out bb tags;`;
  const { remark, elements } = Response.parse(await askOverpass(query, TIMEOUT_MS));
  if (remark && !elements.length) throw new Error(`Overpass: ${remark}`);
  const areas = elements.flatMap((element): PublicLand[] => {
    const kind = isResidential(element.tags) ? RESIDENTIAL : kindOf(element.tags);
    if (!kind) return [];
    const points = (element.geometry ?? []).filter((p) => p !== null);
    if (element.type === "way" && points.length >= 4) return [{ kind, outline: points.slice(0, -1).map(({ lat: y, lon: x }) => [x, y]) }];
    // A large area made of several pieces, such as a campus: its bounding box is close enough.
    if (element.type === "relation" && element.bounds) {
      const { minlat, minlon, maxlat, maxlon } = element.bounds;
      return [{ kind, outline: [[minlon, minlat], [maxlon, minlat], [maxlon, maxlat], [minlon, maxlat]] }];
    }
    if (element.lat === undefined || element.lon === undefined) return [];
    const [x, y] = [element.lon, element.lat];
    return [{ kind, outline: [[x - POINT_HALF, y - POINT_HALF], [x + POINT_HALF, y - POINT_HALF], [x + POINT_HALF, y + POINT_HALF], [x - POINT_HALF, y + POINT_HALF]] }];
  });
  return {
    publicLand: areas.filter(({ kind }) => kind !== RESIDENTIAL),
    residential: areas.filter(({ kind }) => kind === RESIDENTIAL).map(({ outline }) => outline),
  };
}
