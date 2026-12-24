/**
 * Step 3 of the Islamabad data: the outline of every named sector, sub-sector and society, for drawing
 * the boundary of a place someone searches for. Sectors such as F-7 have no outline of their own in
 * OpenStreetMap, only their sub-sectors (F-7/1 to F-7/4), so a sector is drawn around all of them.
 *
 *   node --import ./scripts/test-hooks.mjs scripts/data/islamabad/places.ts <work folder>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LngLat } from "@/features/map/geo";
import { type CityPlace, OUT_DIR, PLACES_FILE } from "./area";

const [workDir] = process.argv.slice(2);
if (!workDir) throw new Error("Usage: places.ts <work folder>");

/** The app is in English, and some areas are named only in Urdu. */
const ENGLISH = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u;
/** A CDA sector or sub-sector name, such as "F-7" or "G-11/2". */
const SECTOR = /^([A-I])\s*-\s*(\d{1,2})(?:\s*\/\s*\d)?$/i;
const DECIMALS = 5;

const areas = readFileSync(join(workDir, "areas.ndjson"), "utf8").split("\n").filter(Boolean)
  .map((line) => JSON.parse(line) as { tags: Record<string, string>; outlines: LngLat[][] });
const round = ([x, y]: LngLat): LngLat => [Number(x.toFixed(DECIMALS)), Number(y.toFixed(DECIMALS))];

/** Andrew's monotone chain: the smallest convex outline around all the points. */
function hull(points: LngLat[]): LngLat[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: LngLat, a: LngLat, b: LngLat) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: LngLat[]) => {
    const out: LngLat[] = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

const byName = new Map<string, LngLat[][]>();
const sectors = new Map<string, LngLat[]>();
for (const { tags, outlines } of areas) {
  if (tags.landuse !== "residential") continue;
  const name = [tags["name:en"], tags.name].find((n) => n && ENGLISH.test(n))?.trim();
  if (!name) continue;
  byName.set(name, [...(byName.get(name) ?? []), ...outlines.map((ring) => ring.map(round))]);
  const sector = SECTOR.exec(name);
  if (sector) {
    const key = `${sector[1].toUpperCase()}-${sector[2]}`;
    sectors.set(key, [...(sectors.get(key) ?? []), ...outlines.flat()]);
  }
}
const places: CityPlace[] = [...byName].map(([name, outlines]) => ({ name, outlines }));
for (const [name, points] of sectors) if (!byName.has(name)) places.push({ name, outlines: [hull(points).map(round)] });
writeFileSync(join(process.cwd(), OUT_DIR, PLACES_FILE), JSON.stringify(places));
console.log(`Wrote ${places.length} places, ${sectors.size} of them whole sectors`);
