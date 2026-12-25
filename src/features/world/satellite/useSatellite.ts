import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Plot } from "@/core/contracts";
import { samplePlot } from "@/core/fixtures";
import { TILE_SIZE, globalPixel, metresPerPixel } from "./tileMath";

/** Esri's World Imagery tiles, as documented for ArcGIS Location Platform raster basemaps. */
const TILE_URL = "https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile";
export const SATELLITE_ATTRIBUTION = "Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community";

/**
 * Two layers of imagery: a sharp one around the house, at about 25 cm a pixel over half a kilometre,
 * and a coarse one beneath it of the city around, so the neighbourhood runs on as far as you can see.
 */
const NEAR = { zoom: 19, tiles: 8 };
const NEAR_FALLBACK = { zoom: 18, tiles: 4 };
/** About 6 km across at 4 m a pixel: the city around the plot, for looking from far away. */
const FAR = { zoom: 15, tiles: 6 };
const ANISOTROPY = 16;

/** One stitched picture: its texture, the global pixel of its top-left corner, its size and zoom. */
export interface SatelliteLayer { texture: CanvasTexture; origin: [number, number]; size: number; zoom: number; metres: number }
export type Satellite = SatelliteLayer & { far: SatelliteLayer | null };

/** The sample house is the judges' safe path and must never call a map service. */
export const isSamplePlot = (plot: Plot) =>
  plot.center.lat === samplePlot.center.lat && plot.center.lng === samplePlot.center.lng;

function loadTile(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    // A missing tile leaves a gap in the ground, which is better than no ground.
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

/** Stitches a square of tiles centred on a point, or null if none of them load. */
async function loadLayer(lat: number, lng: number, { zoom, tiles }: { zoom: number; tiles: number }, key: string): Promise<SatelliteLayer | null> {
  const [cx, cy] = globalPixel(lat, lng, zoom);
  const [tx0, ty0] = [Math.floor(cx / TILE_SIZE - tiles / 2 + 0.5), Math.floor(cy / TILE_SIZE - tiles / 2 + 0.5)];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TILE_SIZE * tiles;
  const ctx = canvas.getContext("2d");
  const loaded = await Promise.all(Array.from({ length: tiles * tiles }, (_, i) => {
    const [col, row] = [i % tiles, Math.floor(i / tiles)];
    return loadTile(`${TILE_URL}/${zoom}/${ty0 + row}/${tx0 + col}?token=${encodeURIComponent(key)}`)
      .then((image) => { if (image) ctx?.drawImage(image, col * TILE_SIZE, row * TILE_SIZE); return image !== null; });
  }));
  if (!loaded.some(Boolean)) return null;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = ANISOTROPY;
  return { texture, origin: [tx0 * TILE_SIZE, ty0 * TILE_SIZE], size: canvas.width, zoom, metres: canvas.width * metresPerPixel(lat, zoom) };
}

const KEY = process.env.NEXT_PUBLIC_ARCGIS_API_KEY;
/** Pictures already fetched or on their way, by place, so the 3D view can open on them at once. */
const fetched = new Map<string, Promise<Satellite | null>>();
/** Only the last few places are kept; older pictures are freed. */
const KEPT_PLACES = 3;
const placeKey = ({ lat, lng }: Plot["center"]) => `${lat.toFixed(6)},${lng.toFixed(6)}`;

/** Whether this plot gets satellite surroundings at all: a real plot, with a key. */
export const hasSatellite = (plot: Plot) => Boolean(KEY) && !isSamplePlot(plot);

/** Starts fetching a plot's pictures, or returns the fetch already under way. Call early, before 3D opens. */
export function prefetchSatellite(plot: Plot): Promise<Satellite | null> {
  const id = placeKey(plot.center);
  const known = fetched.get(id);
  if (known) return known;
  if (!KEY || !hasSatellite(plot)) return Promise.resolve(null);
  const { lat, lng } = plot.center;
  const key = KEY;
  const loading = Promise.all([
    loadLayer(lat, lng, NEAR, key).then((layer) => layer ?? loadLayer(lat, lng, NEAR_FALLBACK, key)),
    loadLayer(lat, lng, FAR, key),
  ]).then(([near, far]): Satellite | null => (near ? { ...near, far } : null));
  fetched.set(id, loading);
  for (const old of [...fetched.keys()].slice(0, Math.max(0, fetched.size - KEPT_PLACES))) {
    void fetched.get(old)?.then((s) => { s?.texture.dispose(); s?.far?.texture.dispose(); });
    fetched.delete(old);
  }
  return loading;
}

/**
 * Satellite imagery under and around a real plot, or null for the sample, without a key, or if it
 * failed; and whether it is still on its way.
 */
export function useSatellite(plot: Plot): { satellite: Satellite | null; pending: boolean } {
  const [loaded, setLoaded] = useState<{ id: string; satellite: Satellite | null } | null>(null);
  const id = placeKey(plot.center);
  const skip = !hasSatellite(plot);

  useEffect(() => {
    if (skip) return;
    let cancelled = false;
    void prefetchSatellite(plot).then((satellite) => { if (!cancelled) setLoaded({ id, satellite }); });
    return () => { cancelled = true; };
    // The plot's place is the only thing that changes which pictures are needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip, id]);

  if (skip) return { satellite: null, pending: false };
  return loaded?.id === id ? { satellite: loaded.satellite, pending: false } : { satellite: null, pending: true };
}
