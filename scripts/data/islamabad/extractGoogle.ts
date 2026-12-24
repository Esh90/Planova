/**
 * Step 1b of the Islamabad data: keep the Islamabad buildings of Google's Open Buildings (v3, CC BY 4.0
 * and ODbL), read as it streams in, so the 1.3 GB file for the region never has to be stored.
 *
 *   curl -sL https://storage.googleapis.com/open-buildings-data/v3/polygons_s2_level_4_gzip/38d_buildings.csv.gz \
 *     | node --import ./scripts/test-hooks.mjs scripts/data/islamabad/extractGoogle.ts <work folder>
 *
 * Google detected these outlines in recent satellite pictures; in Islamabad they find far more houses
 * than Microsoft's outlines do, so a plot is only called vacant when Google sees no building there either.
 */
import { createWriteStream } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { EXTRACT_BOX } from "./area";

const [workDir] = process.argv.slice(2);
if (!workDir) throw new Error("Usage: extractGoogle.ts <work folder>");
const DECIMALS = 7;
const PROGRESS_EVERY = 2_000_000;

const out = createWriteStream(join(workDir, "buildings-google.ndjson"));
let [read, kept] = [0, 0];
for await (const line of createInterface({ input: process.stdin.pipe(createGunzip()), crlfDelay: Infinity })) {
  if (++read % PROGRESS_EVERY === 0) console.log(`  ${(read / 1e6).toFixed(0)} million read, ${kept} kept`);
  // latitude,longitude,area_in_meters,confidence,"POLYGON((lng lat, ...))",plus_code
  const [latText, lngText] = line.split(",", 2);
  const [lat, lng] = [Number(latText), Number(lngText)];
  if (!(lat >= EXTRACT_BOX.south && lat <= EXTRACT_BOX.north && lng >= EXTRACT_BOX.west && lng <= EXTRACT_BOX.east)) continue;
  const ring = /POLYGON\(\(([^)]*)\)/.exec(line)?.[1];
  if (!ring) continue;
  const outline = ring.split(",").map((pair) => pair.trim().split(" ").map((value) => Number(Number(value).toFixed(DECIMALS))));
  if (outline.length < 4 || outline.some((point) => point.length !== 2 || point.some(Number.isNaN))) continue;
  out.write(`${JSON.stringify({ outline })}\n`);
  kept++;
}
out.end();
console.log(`Read ${read} buildings, kept ${kept} in the Islamabad box`);
