import { z } from "zod";
import { askOverpass } from "@/server/overpass";
import type { NeighbourSource } from "./types";

const TIMEOUT_MS = 4000;
const RADIUS_METRES = 90;
/** Nearby requests share one cached answer: 4 decimals is about 11 m. */
const GRID_DECIMALS = 4;

const Response = z.object({
  /** Overpass reports some failures inside a normal answer. */
  remark: z.string().optional(),
  elements: z.array(z.object({
    id: z.number(),
    tags: z.record(z.string(), z.string()).default({}),
    geometry: z.array(z.object({ lat: z.number(), lon: z.number() })).min(4),
  })),
});

function floorsFrom(levels: string | undefined): number | undefined {
  const floors = Math.round(Number(levels));
  return levels && floors >= 1 ? floors : undefined;
}

/** OpenStreetMap buildings. */
export const overpass: NeighbourSource = {
  async buildingsNear({ lat, lng }) {
    const around = `${RADIUS_METRES},${lat.toFixed(GRID_DECIMALS)},${lng.toFixed(GRID_DECIMALS)}`;
    const query = `[out:json][timeout:4];way[building](around:${around});out geom;`;
    const { remark, elements } = Response.parse(await askOverpass(query, TIMEOUT_MS));
    if (remark && !elements.length) throw new Error(`Overpass: ${remark}`);
    return elements.map(({ id, tags, geometry }) => ({
      id: `osm-${id}`, floors: floorsFrom(tags["building:levels"]),
      outline: geometry.slice(0, -1).map(({ lat: pointLat, lon }) => [lon, pointLat]),
    }));
  },
};
