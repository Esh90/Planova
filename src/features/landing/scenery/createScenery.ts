import { Map as MapLibreMap, type MapOptions, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/features/map/worker";
import { basemapStyle, ESRI_CREDIT, hasSatellite, STREET_MAP } from "@/features/map/basemap";
import { token } from "@/features/map/plotLayers";
import type { Camera } from "./path";

/** Satellite pictures of our streets stop at this zoom level. */
const SHARPEST_PICTURE = 19;
/** Height data any finer than this makes no visible difference from the air. */
const FINEST_HEIGHTS = 11;
const HEIGHTS = "heights";
/** Slightly taller than real, so the hills read well on a flat screen. */
const HILL_SCALE = 1.35;
/** Below this height above the street the ground is drawn flat. */
const FLAT_FROM_ZOOM = 15.5;

/** The photograph alone, without roads and names on top, laid over the real hills under a dusk sky. */
function sceneryStyle(style: StyleSpecification): StyleSpecification {
  const pictures = Object.entries(style.sources).filter(([, { type }]) => type === "raster")
    .map(([id, source]) => [id, { ...source, maxzoom: SHARPEST_PICTURE }]);
  return {
    ...style,
    sources: {
      ...Object.fromEntries(pictures),
      [HEIGHTS]: {
        type: "raster-dem", encoding: "terrarium", tileSize: 512, maxzoom: FINEST_HEIGHTS, attribution: "© Mapterhorn",
        tiles: ["https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"],
      },
    },
    layers: style.layers.filter(({ type }) => type === "raster" || type === "background"),
    terrain: { source: HEIGHTS, exaggeration: HILL_SCALE },
    sky: {
      "sky-color": token("navy-700"), "horizon-color": token("sand-200"), "fog-color": token("navy-300"),
      "sky-horizon-blend": 0.75, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.75, "atmosphere-blend": 0,
    },
  };
}

/** The backup street map is bright and full of names, so it steps back behind the words. */
const dimmed = (style: StyleSpecification): StyleSpecification => ({
  ...style,
  layers: style.layers.map((layer) => (layer.type === "raster" ? { ...layer, paint: { "raster-brightness-max": 0.45, "raster-saturation": -0.6 } } : layer)),
});

/** Turns the hills off near the ground, where they only make the picture less steady. */
export function keepSteady(map: MapLibreMap, zoom: number) {
  const hilly = zoom < FLAT_FROM_ZOOM;
  if (hilly !== Boolean(map.getTerrain())) map.setTerrain(hilly ? { source: HEIGHTS, exaggeration: HILL_SCALE } : null);
}

/** Darkens the photograph under the words. It sits below the labels and the map credit, so both stay clear. */
function addShade(map: MapLibreMap, look: string) {
  const shade = document.createElement("div");
  shade.className = `pointer-events-none absolute left-0 top-0 w-full ${look}`;
  // The canvas container has no height of its own.
  shade.style.height = "100lvh";
  map.getCanvas().after(shade);
}

export const CREDIT_LOOK =
  "font-[inherit]! [&_.maplibregl-ctrl-attrib]:bg-transparent! [&_.maplibregl-ctrl-attrib]:text-navy-100! " +
  "[&_.maplibregl-ctrl-attrib_a]:text-navy-100! [&_.maplibregl-ctrl-attrib]:text-[10px]!";

interface SceneryOptions { container: HTMLElement; camera: Camera; shade: string; onReady: (map: MapLibreMap) => void }

/**
 * A real place in 3D. It can't be dragged, so it never traps scrolling.
 * Without graphics support there is no map, and the page keeps its plain dark background.
 */
export function createScenery({ container, camera, shade, onReady }: SceneryOptions): () => void {
  const options: MapOptions = {
    container, ...camera, interactive: false, maxPitch: 80, fadeDuration: 0,
    attributionControl: { compact: false, customAttribution: hasSatellite ? ESRI_CREDIT : undefined },
  };
  let map: MapLibreMap;
  try {
    map = new MapLibreMap(options);
  } catch (error) {
    console.warn("This browser can't draw the 3D map", error);
    return () => {};
  }
  let started = false;
  map.once("style.load", () => { started = true; addShade(map, shade); onReady(map); });
  map.on("error", ({ error }) => {
    if (started) return console.warn("Part of the 3D map didn't load", error.message);
    started = true;
    // Changing the style on its way in would wait for the refused one, so this one is prepared first.
    map.setStyle(dimmed(sceneryStyle(STREET_MAP)));
  });
  map.setStyle(basemapStyle(), { transformStyle: (_, next) => sceneryStyle(next) });
  return () => map.remove();
}
