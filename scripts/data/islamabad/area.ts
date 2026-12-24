/** Shared by the Islamabad data build and the app that reads its files. */

/** Where the Islamabad data is cut out: a box around Islamabad Capital Territory, in degrees. */
export const EXTRACT_BOX = { west: 72.75, east: 73.45, south: 33.45, north: 33.85 } as const;

export {
  BIG_AREAS_FILE, BOUNDARY_FILE, LAND_FILE, OUT_DIR, PLACES_FILE, PLOTS_FILE, TILE_DEGREES, TILES_DIR, tileName,
  type CityArea, type CityData, type CityPlace, type CityPlotRow, type CityTile,
} from "@/features/map/city/cityData";

/** Where the data comes from, shown in the app's credits. */
export const SOURCES = [
  "© OpenStreetMap contributors (ODbL), Geofabrik extract of 24 Dec 2026",
  "Microsoft Global ML Building Footprints (ODbL), release of 3 Feb 2026",
  "Google Open Buildings v3 (CC BY 4.0 and ODbL)",
  "ESA WorldCover 10 m 2021 v200 (CC BY 4.0)",
];

/** ESA WorldCover cut to the box: one byte per pixel, rows from north to south, and where the grid lies. */
export const COVER_FILE = "cover.bin";
export const COVER_INFO_FILE = "cover.json";
export interface CoverInfo { west: number; north: number; xStep: number; yStep: number; width: number; height: number }
/** WorldCover classes: tree cover and built-up land. */
export const COVER_TREES = 10;
export const COVER_BUILT = 50;
