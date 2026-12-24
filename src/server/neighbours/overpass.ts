import { z } from "zod";
import type { NeighbourSource } from "./types";

const ENDPOINT = "https://overpass-api.de/api/interpreter";
const TIMEOUT_MS = 4000;
const RADIUS_METRES = 90;
const CACHE_SECONDS = 86_400;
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

/** OpenStreetMap buildings. The browser never calls Overpass directly. */
export const overpass: NeighbourSource = {
  async buildingsNear({ lat, lng }) {
    const around = `${RADIUS_METRES},${lat.toFixed(GRID_DECIMALS)},${lng.toFixed(GRID_DECIMALS)}`;
    const query = `[out:json][timeout:4];way[building](around:${around});out geom;`;
    const response = await fetch(`${ENDPOINT}?data=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": "Planova/0.1" }, signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: CACHE_SECONDS },
    });
    if (!response.ok) throw new Error(`Overpass answered ${response.status}`);
    const { remark, elements } = Response.parse(await response.json());
    if (remark && !elements.length) throw new Error(`Overpass: ${remark}`);
    return elements.map(({ id, tags, geometry }) => ({
      id: `osm-${id}`, floors: floorsFrom(tags["building:levels"]),
      outline: geometry.slice(0, -1).map(({ lat: pointLat, lon }) => [lon, pointLat]),
    }));
  },
};
