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

export function pickRoads(elements: Element[]): Road[] {
  return elements.flatMap((element) => {
    const line = (element.geometry ?? []).filter((point) => point !== null).map(({ lat, lon }): LngLat => [lon, lat]);
    return element.tags.highway && line.length > 1 ? [{ name: englishName(element), line }] : [];
  });
}
