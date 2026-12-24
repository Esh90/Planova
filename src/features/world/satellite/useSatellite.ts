import { useEffect, useState } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import type { Plot } from "@/core/contracts";
import { samplePlot } from "@/core/fixtures";
import { TILE_SIZE, globalPixel } from "./tileMath";

/** Esri's World Imagery tiles, as documented for ArcGIS Location Platform raster basemaps. */
const TILE_URL = "https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile";
export const SATELLITE_ATTRIBUTION = "Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community";
/** Zoom 18 is about half a metre per pixel; a 4 x 4 block covers the whole ground around the plot. */
export const SATELLITE_ZOOM = 18;
const TILES_ACROSS = 4;

export interface Satellite {
  texture: CanvasTexture;
  /** Global pixel of the canvas's top-left corner, and its size in pixels. */
  origin: [number, number];
  size: number;
  zoom: number;
}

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

/** Satellite imagery under a real plot, or null for the sample, without a key, or while loading. */
export function useSatellite(plot: Plot): Satellite | null {
  const [satellite, setSatellite] = useState<Satellite | null>(null);
  const key = process.env.NEXT_PUBLIC_ARCGIS_API_KEY;
  const { lat, lng } = plot.center;
  const skip = !key || isSamplePlot(plot);

  useEffect(() => {
    if (skip) return;
    let cancelled = false;
    const [cx, cy] = globalPixel(lat, lng, SATELLITE_ZOOM);
    const [tx0, ty0] = [Math.floor(cx / TILE_SIZE - TILES_ACROSS / 2 + 0.5), Math.floor(cy / TILE_SIZE - TILES_ACROSS / 2 + 0.5)];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TILE_SIZE * TILES_ACROSS;
    const ctx = canvas.getContext("2d");
    const jobs = Array.from({ length: TILES_ACROSS * TILES_ACROSS }, (_, i) => {
      const [col, row] = [i % TILES_ACROSS, Math.floor(i / TILES_ACROSS)];
      return loadTile(`${TILE_URL}/${SATELLITE_ZOOM}/${ty0 + row}/${tx0 + col}?token=${encodeURIComponent(key ?? "")}`)
        .then((image) => { if (image) ctx?.drawImage(image, col * TILE_SIZE, row * TILE_SIZE); return image !== null; });
    });
    Promise.all(jobs).then((loaded) => {
      if (cancelled || !loaded.some(Boolean)) return;
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      setSatellite({ texture, origin: [tx0 * TILE_SIZE, ty0 * TILE_SIZE], size: canvas.width, zoom: SATELLITE_ZOOM });
    });
    return () => { cancelled = true; };
  }, [skip, key, lat, lng]);

  useEffect(() => () => satellite?.texture.dispose(), [satellite]);
  return skip ? null : satellite;
}
