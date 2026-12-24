import { AttributionControl, Map as MapLibreMap, NavigationControl } from "maplibre-gl";
import { basemapStyle, ESRI_CREDIT, hasSatellite, STREET_MAP } from "./basemap";
import { addPlotLayers } from "./plotLayers";
import { type Camera, withScenery } from "./scenery";

interface OpenMapOptions {
  container: HTMLElement;
  camera: Camera;
  /** Gets the ids of the road and name layers, so they can be hidden during the city tour. */
  onReady: (map: MapLibreMap, labels: string[]) => void;
  onError: () => void;
  onSatelliteOff: () => void;
}

const WIDE_SCREEN = 1024;

/** On a phone the map credit covers half the map, so it starts folded behind its "i" button. */
function foldCredit(map: MapLibreMap) {
  const fold = () => {
    const credit = map.getContainer().querySelector(".maplibregl-compact-show");
    if (!credit) return;
    credit.classList.remove("maplibregl-compact-show");
    credit.removeAttribute("open");
    map.off("render", fold);
  };
  map.on("render", fold);
}

/** Opens the satellite map, or the street map when satellite pictures are refused. */
export function openMap({ container, camera, onReady, onError, onSatelliteOff }: OpenMapOptions): MapLibreMap {
  const map = new MapLibreMap({ container, ...camera, maxPitch: 76, attributionControl: false });
  map.addControl(new AttributionControl({ customAttribution: hasSatellite ? ESRI_CREDIT : undefined }), "bottom-left");
  if (innerWidth < WIDE_SCREEN) foldCredit(map);
  map.addControl(new NavigationControl({ visualizePitch: true }), "top-left");
  let waitingForSatellite = hasSatellite;
  // Not "load": that waits for every map picture, so one slow picture would block placing a plot.
  map.once("style.load", () => {
    waitingForSatellite = false;
    const labels = map.getStyle().layers.filter(({ type }) => type !== "raster" && type !== "background").map(({ id }) => id);
    addPlotLayers(map);
    onReady(map, labels);
  });
  map.on("error", () => {
    if (!waitingForSatellite) return onError();
    waitingForSatellite = false;
    onSatelliteOff();
    // Changing the style on its way in would wait for the refused one, so this one is prepared first.
    map.setStyle(withScenery(STREET_MAP));
  });
  map.setStyle(basemapStyle(), { transformStyle: (_, next) => withScenery(next) });
  return map;
}
