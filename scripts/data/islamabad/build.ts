/**
 * Step 2 of the Islamabad data: from the files step 1 cut out, find every vacant plot of each standard
 * size along the streets of Islamabad's residential areas, and write the map's land-use layer.
 *
 *   node --import ./scripts/test-hooks.mjs scripts/data/islamabad/build.ts <work folder>
 *
 * A plot is kept only when it lies wholly inside Islamabad Capital Territory and inside land mapped as
 * residential, faces a street, and is clear of every building (OpenStreetMap and Microsoft's satellite
 * and Google's satellite outlines), every road at its real width, and every park, school, market or
 * other non-housing land, and when the 10 m satellite land cover shows neither buildings nor trees on it.
 * That says the land is open and zoned for homes. It does not say the plot is for sale or approved.
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { gzipSync } from "node:zlib";
import type { Plot, Vec2 } from "@/core/contracts";
import { type LngLat, planToLngLat } from "@/features/map/geo";
import { groundAround, statusAt } from "@/features/map/landCheck";
import { type LandCategory, categoryOf, kindOf } from "@/features/map/landKinds";
import { PLOT_PRESETS } from "@/features/map/plotSizes";
import type { Road } from "@/features/map/roadList";
import { pickRoads } from "@/server/roads/pickRoads";
import { BIG_AREAS_FILE, BOUNDARY_FILE, type CityArea, type CityData, type CityPlotRow, type CityTile, TILE_DEGREES, TILES_DIR, tileName, COVER_BUILT, COVER_FILE, COVER_INFO_FILE, COVER_TREES, type CoverInfo, LAND_FILE, OUT_DIR, PLOTS_FILE, SOURCES } from "./area";

const [workDir] = process.argv.slice(2);
if (!workDir) throw new Error("Usage: build.ts <work folder>");

type Tags = Record<string, string>;
interface Box { west: number; south: number; east: number; north: number }

/** Streets a house can face. Highways, service lanes and tracks are left out. */
const FACING = new Set(["residential", "living_street", "unclassified", "tertiary", "road"]);
/** Footpaths and cycle paths still can't be built on; they are this wide when no width is mapped. */
const PATH_HALF_WIDTH = 1;
const PATHS = new Set(["footway", "path", "cycleway", "steps", "bridleway"]);
/** The same rules as the plots offered live: a plot stands back from the road edge, with a gap between neighbours. */
const SETBACK = 1.2;
const GAP = 0.3;
/** Grid cells for finding what is near a place quickly, in degrees: about 55 m, and about 1.1 km for big areas. */
const CELL = 0.0005;
const BIG_CELL = 0.01;
/** Areas wider than this, in degrees (about 300 m), are checked by sampling rather than outline by outline. */
const BIG_AREA = 0.003;
/** A big non-housing area covering more than this share of the plot rules it out, as in the live check. */
const BIG_SHARE = 0.1;
const SAMPLES = 5;
/** A plot whose land-cover samples are mostly built-up or mostly trees is a house, paving or a green belt, not an open plot. */
const COVER_LIMIT = 0.5;
const COVER_SAMPLES = 4;
/** Coordinates of the output, in decimals: about 10 cm for plots, and about 1 m for the land-use shapes. */
const PLOT_DECIMALS = 6;
const SHAPE_DECIMALS = 5;
/** Land-use outlines are simplified to within this many degrees, about 2 m, to keep the file small. */
const SIMPLIFY = 0.000018;
const METRES_PER_DEGREE = 111_320;

const boxOf = (points: LngLat[]): Box => {
  const box = { west: Infinity, south: Infinity, east: -Infinity, north: -Infinity };
  for (const [x, y] of points) { box.west = Math.min(box.west, x); box.east = Math.max(box.east, x); box.south = Math.min(box.south, y); box.north = Math.max(box.north, y); }
  return box;
};
const overlaps = (a: Box, b: Box) => a.west <= b.east && b.west <= a.east && a.south <= b.north && b.south <= a.north;

function inside(outline: LngLat[], [x, y]: LngLat): boolean {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [x1, y1] = outline[i], [x2, y2] = outline[j];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) hit = !hit;
  }
  return hit;
}

/** The app is in English, and some areas are named only in Urdu. */
const ENGLISH = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u;
function englishName(tags: Tags): string | null {
  return [tags["name:en"], tags.name].find((name) => name && ENGLISH.test(name)) ?? null;
}

/** Things filed by the grid cells their bounding box covers, so a query only looks nearby. */
class Grid<T> {
  private readonly cells = new Map<string, T[]>();
  private readonly size: number;
  constructor(size: number) { this.size = size; }
  private keys(box: Box): string[] {
    const keys: string[] = [];
    for (let i = Math.floor(box.west / this.size); i <= Math.floor(box.east / this.size); i++) {
      for (let j = Math.floor(box.south / this.size); j <= Math.floor(box.north / this.size); j++) keys.push(`${i},${j}`);
    }
    return keys;
  }
  add(box: Box, item: T) { for (const key of this.keys(box)) { const cell = this.cells.get(key); if (cell) cell.push(item); else this.cells.set(key, [item]); } }
  near(box: Box): T[] {
    const found = new Set<T>();
    for (const key of this.keys(box)) for (const item of this.cells.get(key) ?? []) found.add(item);
    return [...found];
  }
}

async function readLines<T>(file: string): Promise<T[]> {
  const items: T[] = [];
  if (!existsSync(join(workDir, file))) { console.warn(`  ${file} is missing, so it is left out`); return items; }
  for await (const line of createInterface({ input: createReadStream(join(workDir, file)), crlfDelay: Infinity })) if (line) items.push(JSON.parse(line) as T);
  return items;
}

console.log("Loading…");
const boundary = JSON.parse(readFileSync(join(workDir, "boundary.json"), "utf8")) as LngLat[][];
const rawRoads = await readLines<{ id: number; tags: Tags; line: LngLat[] }>("roads.ndjson");
const rawAreas = await readLines<{ id: string; tags: Tags; outlines: LngLat[][] }>("areas.ndjson");
const osmBuildings = await readLines<{ outline: LngLat[]; levels: string | null }>("buildings-osm.ndjson");
// Google's outlines come before Microsoft's: where both saw a building, Google's is kept for the 3D street.
const detected = [
  ...(await readLines<{ outline: LngLat[] }>("buildings-google.ndjson")),
  ...(await readLines<{ outline: LngLat[] }>("buildings-ms.ndjson")),
].map(({ outline }) => outline);
const buildings = [...osmBuildings.map(({ outline }) => outline), ...detected];
console.log(`${rawRoads.length} road lines, ${rawAreas.length} areas, ${buildings.length} buildings`);

const coverInfo = JSON.parse(readFileSync(join(workDir, COVER_INFO_FILE), "utf8")) as CoverInfo;
const cover = readFileSync(join(workDir, COVER_FILE));
const coverAt = ([lng, lat]: LngLat): number => {
  const [x, y] = [Math.floor((lng - coverInfo.west) / coverInfo.xStep), Math.floor((coverInfo.north - lat) / coverInfo.yStep)];
  return x >= 0 && y >= 0 && x < coverInfo.width && y < coverInfo.height ? cover[y * coverInfo.width + x] : 0;
};
/** Built-up or wooded, by the land cover under the plot. */
function coveredUp(plot: Plot): boolean {
  let [built, trees] = [0, 0];
  for (let i = 0; i < COVER_SAMPLES; i++) for (let j = 0; j < COVER_SAMPLES; j++) {
    const value = coverAt(planToLngLat(plot, [((i + 0.5) / COVER_SAMPLES) * plot.width, ((j + 0.5) / COVER_SAMPLES) * plot.depth]));
    if (value === COVER_BUILT) built++; else if (value === COVER_TREES) trees++;
  }
  const all = COVER_SAMPLES ** 2;
  return built / all >= COVER_LIMIT || trees / all >= COVER_LIMIT;
}

// Islamabad's edge: grid cells the edge runs through are checked exactly; other cells all one way.
const boundaryBox = boxOf(boundary.flat());
const edgeCells = new Grid<true>(BIG_CELL);
for (const ring of boundary) ring.forEach((point, i) => { if (i) edgeCells.add(boxOf([ring[i - 1], point]), true); });
const cellInside = new Map<string, boolean>();
const inIslamabad = (point: LngLat): boolean => {
  const [x, y] = point;
  if (x < boundaryBox.west || x > boundaryBox.east || y < boundaryBox.south || y > boundaryBox.north) return false;
  const exact = () => boundary.some((ring) => inside(ring, point));
  if (edgeCells.near({ west: x, east: x, south: y, north: y }).length) return exact();
  const key = `${Math.floor(x / BIG_CELL)},${Math.floor(y / BIG_CELL)}`;
  let known = cellInside.get(key);
  if (known === undefined) { known = exact(); cellInside.set(key, known); }
  return known;
};

const roads: (Road & { kind: string; id: number })[] = rawRoads.flatMap(({ id, tags, line }) => {
  const [road] = pickRoads([{ tags, geometry: line.map(([lon, lat]) => ({ lat, lon })) }]);
  if (!road) return [];
  return [{ ...road, halfWidth: PATHS.has(tags.highway) && !tags.width ? PATH_HALF_WIDTH : road.halfWidth, kind: tags.highway, id }];
});
// Every road piece is filed on its own, so a plot is checked against just the pieces near it.
const roadPieces = new Grid<Road>(CELL);
for (const road of roads) road.line.forEach((point, i) => {
  if (i) roadPieces.add(boxOf([road.line[i - 1], point]), { name: road.name, halfWidth: road.halfWidth, line: [road.line[i - 1], point] });
});

const obstacles = new Grid<LngLat[]>(CELL);
for (const outline of buildings) obstacles.add(boxOf(outline), outline);
interface Area { id: string; outline: LngLat[]; box: Box; name: string | null; kind: string | null; category: LandCategory | null }
const residential = new Grid<Area>(BIG_CELL);
const bigBlockers = new Grid<Area>(BIG_CELL);
const areas: Area[] = rawAreas.flatMap(({ id, tags, outlines }) => outlines.map((outline, part) => ({
  id: `${id}-${part}`, outline, box: boxOf(outline), name: englishName(tags), kind: kindOf(tags), category: categoryOf(tags),
})));
for (const area of areas) {
  if (area.category === "residential") residential.add(area.box, area);
  else if (area.kind) {
    const big = area.box.east - area.box.west > BIG_AREA || area.box.north - area.box.south > BIG_AREA;
    if (big) bigBlockers.add(area.box, area); else obstacles.add(area.box, area.outline);
  }
}

const cornersOf = (plot: Plot): LngLat[] => ([[0, 0], [plot.width, 0], [plot.width, plot.depth], [0, plot.depth]] as Vec2[]).map((corner) => planToLngLat(plot, corner));
const pointBox = ([x, y]: LngLat): Box => ({ west: x, east: x, south: y, north: y });

/** The residential area the whole plot stands in, or null. Corners may fall in two areas that touch. */
function residentialArea(corners: LngLat[]): Area | null {
  let first: Area | null = null;
  for (const corner of corners) {
    const area = residential.near(pointBox(corner)).find((candidate) => inside(candidate.outline, corner));
    if (!area) return null;
    first ??= area;
  }
  return first;
}

function onBigBlocker(plot: Plot, box: Box): boolean {
  const near = bigBlockers.near(box).filter((area) => overlaps(area.box, box));
  if (near.length === 0) return false;
  const samples: LngLat[] = [];
  for (let i = 0; i < SAMPLES; i++) for (let j = 0; j < SAMPLES; j++) samples.push(planToLngLat(plot, [((i + 0.5) / SAMPLES) * plot.width, ((j + 0.5) / SAMPLES) * plot.depth]));
  return near.some((area) => samples.filter((point) => inside(area.outline, point)).length / samples.length > BIG_SHARE);
}

/** Two plots overlap, by the separating-axis test on their corners in metres. */
function clash(a: LngLat[], b: LngLat[]): boolean {
  const [lng0, lat0] = a[0];
  const scale = Math.cos((lat0 * Math.PI) / 180);
  const toMetres = (points: LngLat[]) => points.map(([x, y]): Vec2 => [(x - lng0) * METRES_PER_DEGREE * scale, (y - lat0) * METRES_PER_DEGREE]);
  const [pa, pb] = [toMetres(a), toMetres(b)];
  for (const shape of [pa, pb]) {
    for (let i = 0; i < 2; i++) {
      const [x1, y1] = shape[i], [x2, y2] = shape[i + 1];
      const axis: Vec2 = [y1 - y2, x2 - x1];
      const project = (points: Vec2[]) => points.map(([x, y]) => x * axis[0] + y * axis[1]);
      const [ra, rb] = [project(pa), project(pb)];
      // A shared boundary wall is not an overlap: the plots may touch.
      const slack = Math.hypot(...axis) * GAP / 2;
      if (Math.max(...ra) <= Math.min(...rb) + slack || Math.max(...rb) <= Math.min(...ra) + slack) return false;
    }
  }
  return true;
}

const roadNames: string[] = [];
const areaNames: string[] = [];
const indexOf = (list: string[], index: Map<string, number>, name: string | null) => {
  if (!name) return -1;
  let found = index.get(name);
  if (found === undefined) { found = list.length; list.push(name); index.set(name, found); }
  return found;
};
const roadIndex = new Map<string, number>(), areaIndex = new Map<string, number>();
const toDegrees = (radians: number) => (radians * 180) / Math.PI;
const fixed = (value: number, decimals: number) => Number(value.toFixed(decimals));

let coveredOut = 0;
function plotsOfSize(size: { width: number; depth: number }): CityPlotRow[] {
  coveredOut = 0;
  const kept = new Grid<LngLat[]>(CELL);
  const rows: CityPlotRow[] = [];
  const reach = (size.depth + size.width) / METRES_PER_DEGREE;
  for (const road of roads) {
    if (!FACING.has(road.kind)) continue;
    const halfWidth = road.halfWidth ?? 0;
    for (let i = 1; i < road.line.length; i++) {
      const [a, b] = [road.line[i - 1], road.line[i]];
      if (!inIslamabad(a) && !inIslamabad(b)) continue;
      const scale = Math.cos((a[1] * Math.PI) / 180);
      const [ex, ny] = [(b[0] - a[0]) * METRES_PER_DEGREE * scale, (b[1] - a[1]) * METRES_PER_DEGREE];
      const length = Math.hypot(ex, ny);
      if (length < size.width) continue;
      const near = boxOf([a, b]);
      const search = { west: near.west - reach / scale, east: near.east + reach / scale, south: near.south - reach, north: near.north + reach };
      const nearbyObstacles = obstacles.near(search);
      const nearbyRoads = roadPieces.near(search);
      const along = toDegrees(Math.atan2(ex, ny));
      for (const side of [-1, 1] as const) {
        const bearingDeg = (along + side * 90 + 360) % 360;
        const direction = side === -1 ? 1 : -1;
        const frame = { center: { lng: a[0], lat: a[1] }, width: 0, depth: 0, bearingDeg };
        const first = planToLngLat(frame, [direction * size.width / 2, halfWidth + SETBACK + size.depth / 2]);
        const reference: Plot = { center: { lng: first[0], lat: first[1] }, width: size.width, depth: size.depth, bearingDeg };
        const ground = groundAround(reference, nearbyObstacles, nearbyRoads);
        for (let s = 0; s + size.width <= length; s += size.width + GAP) {
          const [lng, lat] = planToLngLat(reference, [size.width / 2 + direction * s, size.depth / 2]);
          const plot: Plot = { center: { lng, lat }, width: size.width, depth: size.depth, bearingDeg };
          const corners = cornersOf(plot);
          if (!corners.every(inIslamabad)) continue;
          const area = residentialArea(corners);
          if (!area) continue;
          if (statusAt(ground, reference, direction * s, 0) !== "free") continue;
          const box = boxOf(corners);
          if (onBigBlocker(plot, box)) continue;
          if (coveredUp(plot)) { coveredOut++; continue; }
          if (kept.near(box).some((other) => clash(other, corners))) continue;
          kept.add(box, corners);
          rows.push([fixed(lng, PLOT_DECIMALS), fixed(lat, PLOT_DECIMALS), fixed(bearingDeg, 1), indexOf(roadNames, roadIndex, road.name), indexOf(areaNames, areaIndex, area.name)]);
        }
      }
    }
  }
  return rows;
}

const sizes: CityData["sizes"] = {};
for (const preset of PLOT_PRESETS) {
  const started = Date.now();
  sizes[preset.id] = plotsOfSize(preset);
  console.log(`${preset.label}: ${sizes[preset.id]?.length} vacant plots, ${coveredOut} more left out as built-up or wooded land (${((Date.now() - started) / 1000).toFixed(0)} s)`);
}

/** Douglas–Peucker simplification of a closed outline, in degrees. */
function simplify(points: LngLat[], tolerance: number): LngLat[] {
  if (points.length < 5) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [from, to] = stack.pop() ?? [0, 0];
    const [[x1, y1], [x2, y2]] = [points[from], points[to]];
    let [farthest, distance] = [-1, tolerance];
    for (let i = from + 1; i < to; i++) {
      const [x, y] = points[i];
      const length = Math.hypot(x2 - x1, y2 - y1);
      const away = length === 0 ? Math.hypot(x - x1, y - y1) : Math.abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / length;
      if (away > distance) [farthest, distance] = [i, away];
    }
    if (farthest >= 0) { keep[farthest] = 1; stack.push([from, farthest], [farthest, to]); }
  }
  return points.filter((_, i) => keep[i]);
}

const round = (point: LngLat): LngLat => [fixed(point[0], SHAPE_DECIMALS), fixed(point[1], SHAPE_DECIMALS)];
const features: GeoJSON.Feature[] = areas.flatMap(({ outline, category, name, kind }) => {
  if (!category) return [];
  const ring = simplify(outline.map(round), SIMPLIFY);
  if (ring.length < 4 || !ring.some(inIslamabad)) return [];
  return [{ type: "Feature", properties: { category, ...(name && { name }), ...(kind && { kind }) }, geometry: { type: "Polygon", coordinates: [ring] } }];
});
// Bigger areas first, so smaller ones inside them, such as a park in a sector, are drawn on top.
const areaSize = (feature: GeoJSON.Feature) => { const b = boxOf((feature.geometry as GeoJSON.Polygon).coordinates[0] as LngLat[]); return (b.east - b.west) * (b.north - b.south); };
features.sort((x, y) => areaSize(y) - areaSize(x));

const outDir = join(process.cwd(), OUT_DIR);
mkdirSync(outDir, { recursive: true });
const data: CityData = { sizes, roads: roadNames, areas: areaNames, sources: SOURCES };
writeFileSync(join(outDir, PLOTS_FILE), JSON.stringify(data));
writeFileSync(join(outDir, LAND_FILE), JSON.stringify({ type: "FeatureCollection", features }));
writeFileSync(join(outDir, BOUNDARY_FILE), JSON.stringify({ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: boundary.map((ring) => [simplify(ring.map(round), SIMPLIFY)]) } }));
console.log(`Wrote ${features.length} land-use areas and the plots to ${OUT_DIR}`);

// Tiles for the app: the buildings, roads and land around any place in Islamabad, so the 3D street and
// the land check use the same data the plots were found with, without asking OpenStreetMap live.
const tiles = new Map<string, CityTile>();
const tileOf = (key: string): CityTile => {
  let tile = tiles.get(key);
  if (!tile) { tile = { buildings: [], roads: [], areas: [] }; tiles.set(key, tile); }
  return tile;
};
const keysOf = (box: Box): string[] => {
  const keys: string[] = [];
  for (let i = Math.floor(box.west / TILE_DEGREES); i <= Math.floor(box.east / TILE_DEGREES); i++) {
    for (let j = Math.floor(box.south / TILE_DEGREES); j <= Math.floor(box.north / TILE_DEGREES); j++) keys.push(tileName(i, j));
  }
  return keys;
};
const near = (box: Box) => overlaps(box, { west: boundaryBox.west - TILE_DEGREES, east: boundaryBox.east + TILE_DEGREES, south: boundaryBox.south - TILE_DEGREES, north: boundaryBox.north + TILE_DEGREES });
const tilePoint = ([x, y]: LngLat): LngLat => [fixed(x, PLOT_DECIMALS), fixed(y, PLOT_DECIMALS)];
const middleOf = (outline: LngLat[]): LngLat => [outline.reduce((sum, [x]) => sum + x, 0) / outline.length, outline.reduce((sum, [, y]) => sum + y, 0) / outline.length];

// One outline per building: OpenStreetMap's first, then detected ones that no kept outline already covers.
const placed = new Grid<LngLat[]>(CELL);
let tileBuildings = 0;
const place = (outline: LngLat[], floors?: number) => {
  const middle = middleOf(outline);
  if (!near(boxOf(outline)) || placed.near(pointBox(middle)).some((other) => inside(other, middle))) return;
  placed.add(boxOf(outline), outline);
  const [key] = keysOf(pointBox(middle));
  tileOf(key).buildings.push(floors ? { outline: outline.map(tilePoint), floors } : { outline: outline.map(tilePoint) });
  tileBuildings++;
};
for (const { outline, levels } of osmBuildings) { const floors = Math.round(Number(levels)); place(outline, levels && floors >= 1 ? floors : undefined); }
for (const outline of detected) place(outline);
for (const road of roads) {
  const box = boxOf(road.line);
  if (!near(box)) continue;
  const saved = { name: road.name, line: road.line.map(tilePoint), halfWidth: road.halfWidth, ...(road.minor && { minor: true }) };
  for (const key of keysOf(box)) tileOf(key).roads.push(saved);
}
// Big areas, such as a whole sector or the national park, are kept once in their own file rather than in every tile.
const bigAreas: CityArea[] = [];
for (const area of areas) {
  const kind = area.category === "residential" ? null : area.kind;
  if ((area.category !== "residential" && !kind) || !near(area.box)) continue;
  const saved: CityArea = { id: area.id, kind, outline: simplify(area.outline.map(round), SIMPLIFY) };
  if (area.box.east - area.box.west > BIG_AREA || area.box.north - area.box.south > BIG_AREA) bigAreas.push(saved);
  else for (const key of keysOf(area.box)) tileOf(key).areas.push(saved);
}
const tilesDir = join(outDir, TILES_DIR);
rmSync(tilesDir, { recursive: true, force: true });
mkdirSync(tilesDir, { recursive: true });
let bytes = 0;
/** A tile is written only if some of it is in Islamabad: Rawalpindi's streets inside the same box are left out. */
const TILE_SAMPLES = 6;
const tileInIslamabad = (key: string) => {
  const [column, row] = key.split("_").map(Number);
  for (let i = 0; i <= TILE_SAMPLES; i++) for (let j = 0; j <= TILE_SAMPLES; j++) {
    if (inIslamabad([(column + i / TILE_SAMPLES) * TILE_DEGREES, (row + j / TILE_SAMPLES) * TILE_DEGREES])) return true;
  }
  return false;
};
for (const [key, tile] of tiles) {
  if (!tileInIslamabad(key)) { tileBuildings -= tile.buildings.length; tiles.delete(key); continue; }
  const packed = gzipSync(JSON.stringify(tile));
  bytes += packed.length;
  writeFileSync(join(tilesDir, `${key}.json.gz`), packed);
}
const bigPacked = gzipSync(JSON.stringify(bigAreas));
writeFileSync(join(outDir, BIG_AREAS_FILE), bigPacked);
console.log(`Wrote ${tiles.size} tiles with ${tileBuildings} buildings (${(bytes / 1e6).toFixed(1)} MB) and ${bigAreas.length} big areas (${(bigPacked.length / 1e6).toFixed(1)} MB)`);
