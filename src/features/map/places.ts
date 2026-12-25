import { z } from "zod";
import type { LngLat } from "./geo";

/** A place to jump to: what to call it, a line of context, what kind of place it is, and where it is. */
export interface Suggestion { name: string; context: string; kind: string; position: LngLat }

/**
 * Photon searches OpenStreetMap as you type and is built for it. Nominatim searches the same data
 * more strictly, once, when the search is sent. Both are free; OpenStreetMap is credited under the list.
 */
const PHOTON_URL = "https://photon.komoot.io/api/";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const LIMIT = 6;
const TIMEOUT_MS = 5000;
/** Two results closer than this, in degrees (about 50 m), are the same place. */
const SAME_PLACE = 0.0005;

const PhotonResponse = z.object({
  features: z.array(z.object({
    geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
    properties: z.object({
      name: z.string().optional(), street: z.string().optional(), housenumber: z.string().optional(), district: z.string().optional(),
      city: z.string().optional(), state: z.string().optional(), country: z.string().optional(), osm_value: z.string().optional(),
    }),
  })),
});
const NominatimResponse = z.array(z.object({ lat: z.string(), lon: z.string(), name: z.string().optional(), display_name: z.string(), type: z.string().optional() }));

/** "tourism=hostel" style values in plain words: "Hostel". */
const kindOf = (value?: string) => (value ? value.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "Place");

function unique(list: Suggestion[]): Suggestion[] {
  return list.filter((a, i) => list.findIndex((b) =>
    Math.abs(a.position[0] - b.position[0]) < SAME_PLACE && Math.abs(a.position[1] - b.position[1]) < SAME_PLACE && a.name === b.name) === i);
}

/** Places matching what has been typed so far, nearest the map first when it knows where it is looking. */
export async function suggestPlaces(query: string, signal: AbortSignal, near?: LngLat): Promise<Suggestion[]> {
  const params = new URLSearchParams({ q: query, limit: String(LIMIT), lang: "en" });
  if (near) { params.set("lon", String(near[0])); params.set("lat", String(near[1])); }
  const response = await fetch(`${PHOTON_URL}?${params}`, { signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) });
  if (!response.ok) throw new Error(`Place search answered ${response.status}`);
  const { features } = PhotonResponse.parse(await response.json());
  return unique(features.map(({ geometry, properties: p }) => {
    const street = [p.housenumber, p.street].filter(Boolean).join(" ");
    const name = p.name ?? (street || p.city || p.country || "Unnamed place");
    const context = [p.name ? street : null, p.district, p.city, p.state, p.country].filter((part) => part && part !== name).join(", ");
    return { name, context, kind: kindOf(p.osm_value), position: geometry.coordinates };
  }));
}

/** The stricter search, for when the search is sent: everything Photon found plus Nominatim's matches. */
export async function searchEverywhere(query: string, signal: AbortSignal): Promise<Suggestion[]> {
  const params = new URLSearchParams({ q: query, format: "jsonv2", limit: String(LIMIT), "accept-language": "en" });
  const [photon, nominatim] = await Promise.allSettled([
    suggestPlaces(query, signal),
    fetch(`${NOMINATIM_URL}?${params}`, { signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) })
      .then(async (response) => NominatimResponse.parse(await response.json())),
  ]);
  const fromNominatim = nominatim.status === "fulfilled" ? nominatim.value.map((r): Suggestion => {
    const [first, ...rest] = r.display_name.split(", ");
    return { name: r.name || first, context: rest.join(", "), kind: kindOf(r.type), position: [Number(r.lon), Number(r.lat)] };
  }) : [];
  if (photon.status === "rejected" && nominatim.status === "rejected") throw photon.reason;
  return unique([...(photon.status === "fulfilled" ? photon.value : []), ...fromNominatim]).slice(0, LIMIT + 2);
}
