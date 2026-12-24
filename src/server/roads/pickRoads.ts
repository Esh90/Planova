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

/**
 * Typical full widths in metres, kerb to kerb, for when a road has no width or lanes mapped: our own
 * estimates for Pakistani cities, on the wide side so a plot never sits on the carriageway.
 */
const TYPICAL_WIDTH: Record<string, number> = {
  motorway: 24, trunk: 20, primary: 15, secondary: 12, tertiary: 9, unclassified: 7, road: 7, residential: 6,
  living_street: 5, busway: 7, service: 4, pedestrian: 4, track: 3.5,
};
const LANE_WIDTH = 3.3;
/** A one-way half of a divided road carries about this share of the whole width. */
const ONE_WAY_SHARE = 0.55;

function widthOf(tags: Record<string, string>): number {
  const mapped = Number.parseFloat(tags.width ?? "");
  if (mapped > 0) return mapped;
  const lanes = Number.parseInt(tags.lanes ?? "", 10);
  if (lanes > 0) return lanes * LANE_WIDTH;
  const typical = TYPICAL_WIDTH[tags.highway] ?? TYPICAL_WIDTH.road;
  return tags.oneway === "yes" ? typical * ONE_WAY_SHARE : typical;
}

/** Lanes, service roads and tracks: kept for checking the land, but not for turning the plot. */
const MINOR = new Set(["service", "track", "pedestrian", "busway"]);

export function pickRoads(elements: Element[]): Road[] {
  return elements.flatMap((element) => {
    const line = (element.geometry ?? []).filter((point) => point !== null).map(({ lat, lon }): LngLat => [lon, lat]);
    const kind = element.tags.highway;
    if (!kind || line.length < 2) return [];
    const base = { name: englishName(element), line, halfWidth: widthOf(element.tags) / 2 };
    return [MINOR.has(kind) ? { ...base, minor: true } : base];
  });
}
