import { ARCGIS_KEY, esriPictures } from "./esriTiles";
import { googleTiles, hasGoogle, openSession } from "./googleTiles";

/** A set of square map pictures. The address has {z}, {x} and {y} in it. */
export interface Pictures { tiles: string; maxzoom: number }

export interface Basemap {
  /** Null when no satellite service answers. The street map still works then. */
  satellite: Pictures | null;
  streets: Pictures;
  /** Whose name must stay on the map. */
  brand: "Google Maps" | "Powered by Esri" | null;
  /** The companies behind the pictures. For Google it changes with the view, see googleSession. */
  credit: string;
  googleSession: string | null;
}

/** The finest pictures each service has of Pakistani streets. */
const GOOGLE_SHARPEST = 21, ESRI_SHARPEST = 19, OSM_SHARPEST = 19;
const OSM_STREETS: Pictures = { tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxzoom: OSM_SHARPEST };

async function google(): Promise<Basemap> {
  const [satellite, streets] = await Promise.all([openSession("satellite"), openSession("roadmap")]);
  return {
    satellite: { tiles: googleTiles(satellite), maxzoom: GOOGLE_SHARPEST }, streets: { tiles: googleTiles(streets), maxzoom: GOOGLE_SHARPEST },
    brand: "Google Maps", credit: "", googleSession: satellite,
  };
}

async function esri(): Promise<Basemap> {
  const { tiles, credit } = await esriPictures();
  return { satellite: { tiles, maxzoom: ESRI_SHARPEST }, streets: OSM_STREETS, brand: "Powered by Esri", credit, googleSession: null };
}

const STREETS_ONLY: Basemap = { satellite: null, streets: OSM_STREETS, brand: null, credit: "", googleSession: null };

async function choose(): Promise<Basemap> {
  const services = [...(hasGoogle ? [google] : []), ...(ARCGIS_KEY ? [esri] : [])];
  for (const service of services) {
    try {
      return await service();
    } catch (error) {
      console.warn("Satellite pictures were refused, trying the next service", error);
    }
  }
  return STREETS_ONLY;
}

let chosen: Promise<Basemap> | null = null;

/** Google first, then Esri, then the street map. Asked once per visit. */
export const loadBasemap = (): Promise<Basemap> => (chosen ??= choose());
