import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { BIG_AREAS_FILE, type CityArea, type CityTile, TILE_DEGREES, TILES_DIR, tileName } from "@/features/map/city/cityData";
import type { LngLat } from "@/features/map/geo";
import type { Road } from "@/features/map/roadList";
import type { PublicLand } from "@/server/land/landUse";
import type { MappedBuilding } from "@/server/neighbours/types";

/**
 * The buildings, roads and land around a place in Islamabad, read from the data built ahead of time by
 * scripts/data/islamabad. The vacant plots were found with this same data, so the plot chosen, its
 * land check and its 3D street all agree, and nothing waits on OpenStreetMap's busy live servers.
 */
export interface LocalLand { buildings: MappedBuilding[]; roads: Road[]; publicLand: PublicLand[]; residential: LngLat[][] }

const unzip = promisify(gunzip);
const METRES_PER_DEGREE = 111_320;
// Written out in full, so the build includes just this folder with the server (see OUT_DIR).
const FOLDER = join(process.cwd(), "public", "data", "islamabad");

const isMissing = (error: unknown) => error instanceof Error && "code" in error && error.code === "ENOENT";
async function readPacked<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse((await unzip(await readFile(file))).toString("utf8")) as T;
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

// Tiles are read once and kept, since the same streets are asked about again and again.
const tiles = new Map<string, Promise<CityTile | null>>();
const tileAt = (name: string) => {
  let tile = tiles.get(name);
  if (!tile) {
    tile = readPacked<CityTile>(join(FOLDER, TILES_DIR, `${name}.json.gz`));
    tiles.set(name, tile);
    tile.catch(() => tiles.delete(name));
  }
  return tile;
};
let bigAreas: Promise<CityArea[] | null> | null = null;

interface Box { west: number; south: number; east: number; north: number }
const touches = (points: LngLat[], box: Box) => {
  let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) { west = Math.min(west, x); east = Math.max(east, x); south = Math.min(south, y); north = Math.max(north, y); }
  return west <= box.east && east >= box.west && south <= box.north && north >= box.south;
};

/** Everything within some metres of a place, or null where the Islamabad data doesn't reach. */
export async function islamabadNear({ lat, lng }: { lat: number; lng: number }, metres: number): Promise<LocalLand | null> {
  const [dLat, dLng] = [metres / METRES_PER_DEGREE, metres / (METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180))];
  const box = { west: lng - dLng, east: lng + dLng, south: lat - dLat, north: lat + dLat };
  const names: string[] = [];
  for (let i = Math.floor(box.west / TILE_DEGREES); i <= Math.floor(box.east / TILE_DEGREES); i++) {
    for (let j = Math.floor(box.south / TILE_DEGREES); j <= Math.floor(box.north / TILE_DEGREES); j++) names.push(tileName(i, j));
  }
  const found = (await Promise.all(names.map(tileAt))).filter((tile) => tile !== null);
  if (found.length === 0) return null;
  bigAreas ??= readPacked<CityArea[]>(join(FOLDER, BIG_AREAS_FILE));
  const big = (await bigAreas) ?? [];

  const buildings = found.flatMap(({ buildings: list }, t) => list.filter(({ outline }) => touches(outline, box))
    .map(({ outline, floors }, i): MappedBuilding => ({ id: `ict-${names[t]}-${i}`, outline, ...(floors && { floors }) })));
  // A road or area crossing a tile edge is kept in each tile it crosses; it is listed once.
  const roads = new Map<string, Road>();
  for (const tile of found) for (const road of tile.roads) if (touches(road.line, box)) roads.set(`${road.line[0]}|${road.line.length}`, road);
  const areas = new Map<string, CityArea>();
  for (const area of [...found.flatMap((tile) => tile.areas), ...big]) if (touches(area.outline, box)) areas.set(area.id, area);
  return {
    buildings, roads: [...roads.values()],
    publicLand: [...areas.values()].flatMap(({ kind, outline }) => (kind ? [{ kind, outline }] : [])),
    residential: [...areas.values()].filter(({ kind }) => kind === null).map(({ outline }) => outline),
  };
}
