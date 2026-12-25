import { z } from "zod";
import type { LngLat } from "./geo";

export interface Place { label: string; position: LngLat }

const GEOCODE_URL = "https://geocode-api.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates";
const MAX_RESULTS = 5;
const TIMEOUT_MS = 6000;

const GeocodeResponse = z.object({
  candidates: z.array(z.object({ address: z.string(), location: z.object({ x: z.number(), y: z.number() }) })),
});

/** Accepts "33.6495, 72.9968", the format map apps copy. */
export function parseCoordinates(text: string): Place | null {
  const match = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(text);
  if (!match) return null;
  const lat = Number(match[1]), lng = Number(match[2]);
  return Math.abs(lat) <= 85 && Math.abs(lng) <= 180 ? { label: `${lat}, ${lng}`, position: [lng, lat] } : null;
}

export async function searchPlaces(query: string, apiKey: string): Promise<Place[]> {
  const params = new URLSearchParams({ f: "json", SingleLine: query, maxLocations: String(MAX_RESULTS), langCode: "en", token: apiKey });
  const response = await fetch(`${GEOCODE_URL}?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  // ArcGIS reports a refused key inside a normal answer, which fails this check.
  const { candidates } = GeocodeResponse.parse(await response.json());
  return candidates.map(({ address, location }) => ({ label: address, position: [location.x, location.y] }));
}
