import type { LayerSpecification, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import type { Basemap, Pictures } from "./basemap";

const TILE_PIXELS = 256;
const GROUND = "ground";
/** What shows while pictures load: dark like the satellite view, or light like the street map. */
const groundColour = (satellite: boolean) => token(satellite ? "navy-900" : "navy-50");
/** Coarse pictures cover four times the width, so a few of them fill the screen at once. */
const COARSE_PIXELS = TILE_PIXELS * 4;
/** Pulls the pictures towards the forest colours of the page, and keeps their detail. */
const TONE = { "raster-saturation": -0.28, "raster-contrast": 0.04, "raster-brightness-min": 0.05, "raster-fade-duration": 0 };
const TINT_STRENGTH = 0.1;

const SATELLITE = ["satellite-coarse", "satellite", "tint"];
const STREETS = "streets";

/** Map paint can't use CSS classes, so brand colours are read from tokens.css. */
export const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

const source = ({ tiles, maxzoom }: Pictures, tileSize: number) => ({ type: "raster" as const, tiles: [tiles], maxzoom, tileSize });

/**
 * The satellite pictures with a coarse copy underneath, so fast movement never shows a hole.
 * On a high-density screen the pictures are one level finer, so every screen pixel has its own detail.
 */
export function mapStyle({ satellite, streets }: Basemap): StyleSpecification {
  const finest = window.devicePixelRatio > 1 ? TILE_PIXELS / 2 : TILE_PIXELS;
  const layers: LayerSpecification[] = [{ id: GROUND, type: "background", paint: { "background-color": groundColour(satellite !== null) } }];
  if (satellite) {
    layers.push(
      { id: "satellite-coarse", type: "raster", source: "satellite-coarse", paint: TONE },
      { id: "satellite", type: "raster", source: "satellite", paint: TONE },
      { id: "tint", type: "background", paint: { "background-color": token("navy-500"), "background-opacity": TINT_STRENGTH } },
    );
  }
  layers.push({ id: STREETS, type: "raster", source: STREETS, layout: { visibility: satellite ? "none" : "visible" }, paint: { "raster-saturation": -0.35 } });
  return {
    version: 8, layers,
    sources: {
      [STREETS]: source(streets, TILE_PIXELS),
      ...(satellite && { satellite: source(satellite, finest), "satellite-coarse": source(satellite, COARSE_PIXELS) }),
    },
  };
}

/** Switches between the satellite pictures and the street map. */
export function showSatellite(map: MapLibreMap, satellite: boolean): void {
  // A map that was just removed, as React does twice in development, has no style left to change.
  if (!map.getCanvasContainer().isConnected) return;
  SATELLITE.forEach((id) => map.setLayoutProperty(id, "visibility", satellite ? "visible" : "none"));
  map.setLayoutProperty(STREETS, "visibility", satellite ? "none" : "visible");
  map.setPaintProperty(GROUND, "background-color", groundColour(satellite));
}
