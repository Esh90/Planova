import { z } from "zod";
import { askOverpass } from "@/server/overpass";
import type { MappedBuilding, NeighbourSource } from "./types";

const TIMEOUT_MS = 4000;
/** How far around the plot buildings are fetched, in metres. Plots are only offered within it. */
export const RADIUS_METRES = 150;
/** Nearby requests share one cached answer: 4 decimals is about 11 m. */
const GRID_DECIMALS = 4;

const Response = z.object({
  /** Overpass reports some failures inside a normal answer. */
  remark: z.string().optional(),
  elements: z.array(z.object({
    id: z.number(),
    tags: z.record(z.string(), z.string()).default({}),
    geometry: z.array(z.object({ lat: z.number(), lon: z.number() })).min(4).optional(),
    lat: z.number().optional(), lon: z.number().optional(),
  })),
});

function floorsFrom(levels: string | undefined): number | undefined {
  const floors = Math.round(Number(levels));
  return levels && floors >= 1 ? floors : undefined;
}

/** A small square, about 4 m across, around a mapped place, standing in for its building. */
const PLACE_HALF = 0.00002;
const placeOutline = (lon: number, lat: number): [number, number][] => [
  [lon - PLACE_HALF, lat - PLACE_HALF], [lon + PLACE_HALF, lat - PLACE_HALF], [lon + PLACE_HALF, lat + PLACE_HALF], [lon - PLACE_HALF, lat + PLACE_HALF],
];

/** OpenStreetMap buildings. */
export const overpass: NeighbourSource = {
  async buildingsNear({ lat, lng }) {
    const around = `${RADIUS_METRES},${lat.toFixed(GRID_DECIMALS)},${lng.toFixed(GRID_DECIMALS)}`;
    // Building outlines, and places such as shops, schools and hostels whose buildings may have no outline yet.
    const query = `[out:json][timeout:4];(way[building](around:${around});node[~"^(amenity|tourism|shop|office|healthcare|craft)$"~"."](around:${around}););out geom;`;
    const { remark, elements } = Response.parse(await askOverpass(query, TIMEOUT_MS));
    if (remark && !elements.length) throw new Error(`Overpass: ${remark}`);
    return elements.flatMap(({ id, tags, geometry, lat: pointLat, lon: pointLon }): MappedBuilding[] => {
      if (geometry) return [{ id: `osm-${id}`, floors: floorsFrom(tags["building:levels"]), outline: geometry.slice(0, -1).map(({ lat: y, lon: x }) => [x, y]) }];
      return pointLat !== undefined && pointLon !== undefined ? [{ id: `osm-${id}`, outline: placeOutline(pointLon, pointLat), place: true }] : [];
    });
  },
};
