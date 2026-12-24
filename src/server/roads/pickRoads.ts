import { z } from "zod";
import type { LngLat } from "@/features/map/geo";
import type { Road } from "@/features/map/roadList";

const Point = z.object({ lat: z.number(), lon: z.number() });
export const MapElements = z.object({
  /** Overpass reports some failures inside a normal answer. */
  remark: z.string().optional(),
  elements: z.array(z.object({ tags: z.record(z.string(), z.string()).default({}), geometry: z.array(Point.nullable()).optional() })),
});
type Element = z.infer<typeof MapElements>["elements"][number];

/** The app is in English, and many streets are mapped only in Urdu. */
const ENGLISH = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u;

const englishName = ({ tags }: Element): string | null => [tags["name:en"], tags.name].find((name) => name && ENGLISH.test(name)) ?? null;

/** Lanes, service roads and tracks: kept for checking the land, but not for turning the plot. */
const MINOR = new Set(["service", "track", "pedestrian", "busway"]);

export function pickRoads(elements: Element[]): Road[] {
  return elements.flatMap((element) => {
    const line = (element.geometry ?? []).filter((point) => point !== null).map(({ lat, lon }): LngLat => [lon, lat]);
    const kind = element.tags.highway;
    if (!kind || line.length < 2) return [];
    return [MINOR.has(kind) ? { name: englishName(element), line, minor: true } : { name: englishName(element), line }];
  });
}
