import type { Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import type { LngLat } from "./geo";
import { token } from "./plotLayers";

export interface Camera { center: LngLat; zoom: number; pitch: number; bearing: number }

/** Satellite pictures of Pakistani streets stop at this zoom level. */
const SHARPEST_PICTURE = 19;
/** Height data any finer than this makes no visible difference from the air. */
const FINEST_HEIGHTS = 11;
const HEIGHTS = "heights";
/** Slightly taller than real, so the hills read well on a flat screen. */
const HILL_SCALE = 1.35;
const TILE_PIXELS = 256;

const SHARP = "-sharp", COARSE = "-coarse";
/** Coarse pictures cover four times the width, so a few of them fill the screen at once. */
const COARSE_PIXELS = TILE_PIXELS * 4;
const LOOK = { "raster-contrast": 0.08, "raster-fade-duration": 0 };

type Layer = StyleSpecification["layers"][number];

/**
 * High-density screens get a second layer with pictures one level finer, so every screen pixel has its own detail.
 * Coarse pictures lie underneath everything, so fast movement never shows a hole.
 */
function sharpen({ sources, layers }: StyleSpecification): Pick<StyleSpecification, "sources" | "layers"> {
  const dense = window.devicePixelRatio > 1;
  const allSources: StyleSpecification["sources"] = {};
  for (const [id, source] of Object.entries(sources)) {
    allSources[id] = source.type === "raster" ? { ...source, tileSize: TILE_PIXELS, maxzoom: SHARPEST_PICTURE } : source;
    if (source.type === "raster") allSources[id + COARSE] = { ...source, tileSize: COARSE_PIXELS, maxzoom: SHARPEST_PICTURE };
    if (dense && source.type === "raster") allSources[id + SHARP] = { ...source, tileSize: TILE_PIXELS / 2, maxzoom: SHARPEST_PICTURE };
  }
  const allLayers = layers.flatMap((layer): Layer[] => {
    if (layer.type !== "raster") return [layer];
    const styled = { ...layer, paint: { ...LOOK, ...layer.paint } };
    const coarse = { ...styled, id: layer.id + COARSE, source: layer.source + COARSE };
    return dense ? [coarse, styled, { ...styled, id: layer.id + SHARP, source: layer.source + SHARP }] : [coarse, styled];
  });
  return { sources: allSources, layers: allLayers };
}

/** True once the normal satellite pictures for this view are all there. */
export const hasPictures = (map: MapLibreMap): boolean =>
  Object.entries(map.getStyle().sources).every(([id, { type }]) => type !== "raster" || id.endsWith(SHARP) || map.isSourceLoaded(id));

/** Adds the height data and a dusk sky to a map style, and asks for the sharpest pictures there are. */
export function withScenery(style: StyleSpecification): StyleSpecification {
  const { sources, layers } = sharpen(style);
  return {
    ...style,
    sources: {
      ...sources,
      [HEIGHTS]: {
        type: "raster-dem", encoding: "terrarium", tileSize: 512, maxzoom: FINEST_HEIGHTS, attribution: "© Mapterhorn",
        tiles: ["https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"],
      },
    },
    layers,
    sky: {
      "sky-color": token("navy-700"), "horizon-color": token("sand-200"), "fog-color": token("navy-300"),
      "sky-horizon-blend": 0.75, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.75, "atmosphere-blend": 0,
    },
  };
}

export function showHills(map: MapLibreMap, hilly: boolean): void {
  if (hilly !== Boolean(map.getTerrain())) map.setTerrain(hilly ? { source: HEIGHTS, exaggeration: HILL_SCALE } : null);
}
