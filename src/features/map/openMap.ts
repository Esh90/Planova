import { Map as MapLibreMap } from "maplibre-gl";
import type { Basemap } from "./basemap";
import type { LngLat } from "./geo";
import { mapStyle } from "./mapStyle";
import { addCityLayers } from "./city/cityLayers";
import { addPlotLayers } from "./plotLayers";

export interface Camera { center: LngLat; zoom: number }

interface OpenMapOptions {
  container: HTMLElement;
  basemap: Basemap;
  camera: Camera;
  onReady: (map: MapLibreMap) => void;
  onError: () => void;
}

const CLOSEST = 20.5;

/** Opens the map, straight down and with north up, because that is how the pictures were taken. Null on a device without 3D graphics. */
export function openMap({ container, basemap, camera, onReady, onError }: OpenMapOptions): MapLibreMap | null {
  let map: MapLibreMap;
  try {
    map = new MapLibreMap({
      container, ...camera, style: mapStyle(basemap), maxZoom: CLOSEST, maxPitch: 0, dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false,
    });
  } catch (error) {
    console.warn("This device can't show the map", error);
    onError();
    return null;
  }
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  // Not "load": that waits for every map picture, so one slow picture would block placing a plot.
  // Land use and the Islamabad plot markers go first, so the plot layers are drawn over them.
  map.once("style.load", () => { addCityLayers(map); addPlotLayers(map); onReady(map); });
  map.on("error", ({ error }) => { console.warn("Part of the map didn't load", error); onError(); });
  return map;
}
