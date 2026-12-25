/**
 * Step 1 of the Islamabad data: cut the Islamabad area out of the OpenStreetMap extract for Pakistan
 * and out of Microsoft's building footprints, into plain line-per-feature files for step 2.
 *
 *   node --import ./scripts/test-hooks.mjs scripts/data/islamabad/extract.ts <raw folder> <tools folder> <work folder>
 *
 * <raw folder> holds pakistan.osm.pbf (download.geofabrik.de) and the ms-<quadkey>.csv.gz files
 * (github.com/microsoft/GlobalMLBuildingFootprints). <tools folder> has osm-pbf-parser-node installed;
 * it is kept out of the project's own packages because it is only needed here.
 */
import { createReadStream, createWriteStream, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { createGunzip } from "node:zlib";
import { EXTRACT_BOX } from "./area";

type Tags = Record<string, string>;
interface OsmNode { type: "node"; id: number; lat: number; lon: number }
interface OsmWay { type: "way"; id: number; refs: number[]; tags?: Tags }
interface OsmRelation { type: "relation"; id: number; members: { type: string; ref: number; role: string }[]; tags?: Tags }
type OsmItem = OsmNode | OsmWay | OsmRelation | { type?: undefined };
interface Parser { OSMTransform: new (options: object) => NodeJS.ReadWriteStream }

const [rawDir, toolsDir, workDir] = process.argv.slice(2);
if (!rawDir || !toolsDir || !workDir) throw new Error("Usage: extract.ts <raw folder> <tools folder> <work folder>");

/** Tags worth keeping: what a road, a building or an area is, and how wide or tall. */
const WAY_TAGS = [
  "highway", "name", "name:en", "width", "lanes", "oneway", "building", "building:levels", "landuse", "leisure", "amenity",
  "natural", "aeroway", "military", "waterway", "boundary", "admin_level", "type", "area", "office", "tourism", "railway",
];
/** Islamabad Capital Territory, the boundary relation that marks where Islamabad ends. */
const ISLAMABAD_NAMES = new Set(["Islamabad Capital Territory", "Islamabad"]);
/** Coordinates are kept to this many decimals: about a centimetre. */
const DECIMALS = 7;

const insideBox = (lon: number, lat: number) =>
  lon >= EXTRACT_BOX.west && lon <= EXTRACT_BOX.east && lat >= EXTRACT_BOX.south && lat <= EXTRACT_BOX.north;
const round = (value: number) => Number(value.toFixed(DECIMALS));

// Nodes arrive sorted by id, so they are kept in growing typed arrays and found again by binary search.
let nodeIds = new Float64Array(1 << 20), nodeLon = new Float64Array(1 << 20), nodeLat = new Float64Array(1 << 20);
let nodeCount = 0;
function keepNode(id: number, lon: number, lat: number) {
  if (nodeCount === nodeIds.length) {
    const grow = (from: Float64Array) => { const to = new Float64Array(from.length * 2); to.set(from); return to; };
    [nodeIds, nodeLon, nodeLat] = [grow(nodeIds), grow(nodeLon), grow(nodeLat)];
  }
  nodeIds[nodeCount] = id; nodeLon[nodeCount] = lon; nodeLat[nodeCount] = lat; nodeCount++;
}
function nodeAt(id: number): [number, number] | null {
  let [low, high] = [0, nodeCount - 1];
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (nodeIds[middle] === id) return [nodeLon[middle], nodeLat[middle]];
    if (nodeIds[middle] < id) low = middle + 1; else high = middle - 1;
  }
  return null;
}

/** Every way that touches the area, by id: its nodes and its tags. Relations are built from them later. */
const ways = new Map<number, { refs: number[]; tags: Tags }>();
const relations: OsmRelation[] = [];

function take(item: OsmItem) {
  if (item.type === "node") {
    if (insideBox(item.lon, item.lat)) keepNode(item.id, item.lon, item.lat);
  } else if (item.type === "way") {
    if (item.refs.some((ref) => nodeAt(ref) !== null)) ways.set(item.id, { refs: item.refs, tags: item.tags ?? {} });
  } else if (item.type === "relation") {
    const tags = item.tags ?? {};
    const isArea = tags.type === "multipolygon" || tags.type === "boundary";
    if (isArea && item.members.some(({ type, ref }) => type === "way" && ways.has(ref))) relations.push(item);
  }
}

const coordsOf = (refs: number[]) => refs.map(nodeAt);

/** Joins the outer ways of a multipolygon end to end into closed rings. Rings that can't be closed are dropped. */
function rings(memberWays: number[][]): number[][] {
  const open = memberWays.filter((refs) => refs.length >= 2).map((refs) => [...refs]);
  const closed: number[][] = [];
  while (open.length > 0) {
    const ring = open.shift() ?? [];
    let grew = true;
    while (ring[0] !== ring[ring.length - 1] && grew) {
      grew = false;
      for (let i = 0; i < open.length; i++) {
        const next = open[i];
        const end = ring[ring.length - 1];
        if (next[0] === end) ring.push(...next.slice(1));
        else if (next[next.length - 1] === end) ring.push(...[...next].reverse().slice(1));
        else continue;
        open.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (ring.length >= 4 && ring[0] === ring[ring.length - 1]) closed.push(ring);
  }
  return closed;
}

/** A closed ring with every node known, as [lon, lat] pairs, or null. */
function ringCoords(refs: number[]): [number, number][] | null {
  const points = coordsOf(refs);
  if (points.some((point) => point === null)) return null;
  return (points as [number, number][]).map(([lon, lat]) => [round(lon), round(lat)]);
}

const isAreaTags = (tags: Tags) => Boolean(tags.landuse || tags.leisure || tags.amenity || tags.natural || tags.aeroway || tags.military
  || tags.tourism || tags.office || (tags.waterway === "riverbank"));
const pick = (tags: Tags, keys: string[]) => Object.fromEntries(keys.filter((key) => tags[key] !== undefined).map((key) => [key, tags[key]]));
const AREA_KEYS = ["landuse", "leisure", "amenity", "natural", "aeroway", "military", "waterway", "tourism", "office", "name", "name:en"];

async function readOsm() {
  const { OSMTransform } = (await import(pathToFileURL(join(toolsDir, "node_modules", "osm-pbf-parser-node", "parser.js")).href)) as Parser;
  const options = { withTags: { node: false, way: WAY_TAGS, relation: WAY_TAGS }, withInfo: false };
  let seen = 0;
  await pipeline(
    createReadStream(join(rawDir, "pakistan.osm.pbf")),
    new OSMTransform(options),
    new Writable({
      objectMode: true,
      write(batch: OsmItem[], _encoding, done) {
        for (const item of batch) take(item);
        seen += batch.length;
        if (seen % 5_000_000 < batch.length) console.log(`  ${(seen / 1e6).toFixed(0)} million map objects read`);
        done();
      },
    }),
  );
  console.log(`Kept ${nodeCount} nodes, ${ways.size} ways, ${relations.length} relations`);
}

function writeOsm() {
  const roads = createWriteStream(join(workDir, "roads.ndjson"));
  const areas = createWriteStream(join(workDir, "areas.ndjson"));
  const buildings = createWriteStream(join(workDir, "buildings-osm.ndjson"));
  const counts = { roads: 0, areas: 0, buildings: 0 };
  for (const [id, { refs, tags }] of ways) {
    if (tags.highway) {
      // A road partly outside the area keeps its runs of known nodes.
      const runs: [number, number][][] = [[]];
      for (const point of coordsOf(refs)) {
        if (point) runs[runs.length - 1].push([round(point[0]), round(point[1])]); else if (runs[runs.length - 1].length) runs.push([]);
      }
      for (const line of runs.filter((run) => run.length >= 2)) {
        roads.write(`${JSON.stringify({ id, tags: pick(tags, ["highway", "name", "name:en", "width", "lanes", "oneway"]), line })}\n`);
        counts.roads++;
      }
      continue;
    }
    if (refs[0] !== refs[refs.length - 1]) continue;
    const outline = ringCoords(refs);
    if (!outline) continue;
    if (tags.building) {
      buildings.write(`${JSON.stringify({ id, levels: tags["building:levels"] ?? null, outline })}\n`);
      counts.buildings++;
    } else if (isAreaTags(tags)) {
      areas.write(`${JSON.stringify({ id: `w${id}`, tags: pick(tags, AREA_KEYS), outlines: [outline] })}\n`);
      counts.areas++;
    }
  }
  let boundary: [number, number][][] = [];
  for (const relation of relations) {
    const tags = relation.tags ?? {};
    const outer = relation.members.filter(({ type, role }) => type === "way" && role !== "inner").map(({ ref }) => ways.get(ref)?.refs ?? []);
    const outlines = rings(outer).map(ringCoords).filter((ring) => ring !== null);
    if (outlines.length === 0) continue;
    if (tags.type === "boundary") {
      if (ISLAMABAD_NAMES.has(tags.name ?? "") || ISLAMABAD_NAMES.has(tags["name:en"] ?? "")) { console.log(`  boundary ${relation.id} ${tags.name} level ${tags.admin_level}`); if (outlines.length > boundary.length || tags.admin_level === "4") boundary = outlines; }
    } else if (tags.building) {
      for (const outline of outlines) { buildings.write(`${JSON.stringify({ id: relation.id, levels: tags["building:levels"] ?? null, outline })}\n`); counts.buildings++; }
    } else if (isAreaTags(tags)) {
      areas.write(`${JSON.stringify({ id: `r${relation.id}`, tags: pick(tags, AREA_KEYS), outlines })}\n`);
      counts.areas++;
    }
  }
  roads.end(); areas.end(); buildings.end();
  if (boundary.length === 0) throw new Error("The Islamabad Capital Territory boundary was not found in the extract.");
  writeFileSync(join(workDir, "boundary.json"), JSON.stringify(boundary));
  console.log(`Wrote ${counts.roads} road lines, ${counts.areas} areas, ${counts.buildings} OSM buildings, boundary of ${boundary.length} part(s)`);
}

/** Microsoft's footprints come one GeoJSON feature per line, gzipped, one file per map tile. */
async function readMicrosoft() {
  const out = createWriteStream(join(workDir, "buildings-ms.ndjson"));
  let kept = 0;
  for (const file of readdirSync(rawDir).filter((name) => /^ms-\d+\.csv\.gz$/.test(name))) {
    const lines = createInterface({ input: createReadStream(join(rawDir, file)).pipe(createGunzip()), crlfDelay: Infinity });
    for await (const line of lines) {
      if (!line.trim()) continue;
      const feature = JSON.parse(line) as { geometry: { type: string; coordinates: number[][][] } };
      if (feature.geometry.type !== "Polygon") continue;
      const ring = feature.geometry.coordinates[0];
      if (!ring.some(([lon, lat]) => insideBox(lon, lat))) continue;
      out.write(`${JSON.stringify({ outline: ring.map(([lon, lat]) => [round(lon), round(lat)]) })}\n`);
      kept++;
    }
    console.log(`  ${file}: ${kept} buildings so far`);
  }
  out.end();
  console.log(`Wrote ${kept} Microsoft buildings`);
}

console.log("Reading OpenStreetMap…");
await readOsm();
writeOsm();
console.log("Reading Microsoft building footprints…");
await readMicrosoft();
