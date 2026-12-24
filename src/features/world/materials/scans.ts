import { RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from "three";
import type { Tint } from "./palette";
import type { Surface } from "./surfaces";

/**
 * Photo-scanned surfaces from Poly Haven (CC0), in public/textures. `metres` is the real size one
 * copy covers, from Poly Haven's own measurements. `tint` multiplies the photo; most stay white.
 * `lookTint` uses the chosen finish's own colour instead, brightened by that factor: paint on
 * plaster, or a walnut or oak stain on wood. `reliefOnly` keeps a flat paint colour and takes only
 * the scan's surface relief and gloss, as real paint over plaster looks.
 */
export interface Scan { id: string; metres: number; tint?: Tint; lookTint?: number; reliefOnly?: boolean }

const WARM_STUCCO: Tint = [0.97, 0.93, 0.86];
const WARM_GREY: Tint = [0.95, 0.92, 0.86];

export const SCANS: Partial<Record<Surface, Scan>> = {
  wallInterior: { id: "white_plaster_02", metres: 1, lookTint: 1, reliefOnly: true },
  accent: { id: "laminate_floor_02", metres: 1.2, lookTint: 1.9 },
  slats: { id: "laminate_floor_02", metres: 1.2, lookTint: 1.9 },
  ceiling: { id: "white_plaster_02", metres: 1, lookTint: 1, reliefOnly: true },
  wallExterior: { id: "white_stucco_02", metres: 1.8, tint: WARM_STUCCO },
  boundary: { id: "grey_plaster_02", metres: 1, tint: WARM_GREY },
  roof: { id: "smooth_concrete_floor", metres: 2 },
  concrete: { id: "smooth_concrete_floor", metres: 2 },
  kerb: { id: "smooth_concrete_floor", metres: 2 },
  marble: { id: "marble_01", metres: 1.5 },
  wood: { id: "laminate_floor_02", metres: 1.7 },
  tile: { id: "large_grey_tiles", metres: 3 },
  terrazzo: { id: "terrazzo_tiles", metres: 2 },
  pavers: { id: "concrete_pavers", metres: 1.92 },
  terraceTile: { id: "terracotta_floor_tiles", metres: 2.08 },
  ground: { id: "leafy_grass", metres: 2 },
  planting: { id: "leafy_grass", metres: 2 },
  street: { id: "clean_asphalt", metres: 2.1 },
};

export interface ScanTextures { map: Texture; normal: Texture; rough: Texture }

const cache = new Map<string, Promise<ScanTextures | null>>();
const loader = new TextureLoader();

function load(url: string, metres: number, colour: boolean): Promise<Texture> {
  return loader.loadAsync(url).then((texture) => {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.repeat.set(1 / metres, 1 / metres);
    texture.anisotropy = 8;
    if (colour) texture.colorSpace = SRGBColorSpace;
    return texture;
  });
}

/** The colour, normal and roughness photos for a scan, loaded once per page. Null if any is missing. */
export function loadScan(scan: Scan): Promise<ScanTextures | null> {
  const key = `${scan.id}@${scan.metres}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const base = `/textures/${scan.id}`;
  const loading = Promise.all([load(`${base}/diff.jpg`, scan.metres, true), load(`${base}/nor.jpg`, scan.metres, false), load(`${base}/rough.jpg`, scan.metres, false)])
    .then(([map, normal, rough]) => ({ map, normal, rough }))
    .catch((error: unknown) => {
      console.warn(`Scanned texture ${scan.id} could not load; keeping the drawn one.`, error);
      return null;
    });
  cache.set(key, loading);
  return loading;
}
