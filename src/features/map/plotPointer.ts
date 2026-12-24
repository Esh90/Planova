import type { Map as MapLibreMap } from "maplibre-gl";
import type { LngLat } from "./geo";
import { CITY_CLUSTERS, CITY_POINTS, openCluster } from "./city/cityLayers";
import { NEIGHBOUR_FILL, PLOT_FILL, SPOT_FILL } from "./plotLayers";

interface PointerActions {
  /** Look for plots around a tapped place. */
  onPlace: (position: LngLat) => void;
  onSelect: (neighbourId: string) => void;
  onChooseSpot: (spotId: string) => void;
  /** Choose one of the vacant plots of Islamabad, by its place in the data. */
  onChooseCityPlot: (index: number) => void;
}

/**
 * Tap a plot on offer to choose it, a neighbour to set its floors, a group of Islamabad plots to zoom
 * in on it, or anywhere else to look for plots there. Plots can't be dragged: real plots stay where they are.
 */
export function trackPlotPointer(map: MapLibreMap, { onPlace, onSelect, onChooseSpot, onChooseCityPlot }: PointerActions): void {
  map.on("click", (event) => {
    // A tap on a label or pin is for that label, such as choosing a plot; it is not a tap on the ground under it.
    if (event.originalEvent.target instanceof Element && event.originalEvent.target.closest(".maplibregl-marker")) return;
    const [feature] = map.queryRenderedFeatures(event.point, { layers: [SPOT_FILL, PLOT_FILL, CITY_POINTS, CITY_CLUSTERS, NEIGHBOUR_FILL] });
    if (feature?.layer.id === PLOT_FILL) return;
    if (feature?.layer.id === SPOT_FILL) return onChooseSpot(String(feature.properties.id));
    if (feature?.layer.id === CITY_POINTS) return onChooseCityPlot(Number(feature.properties.index));
    if (feature?.layer.id === CITY_CLUSTERS && feature.geometry.type === "Point") {
      const [lng, lat] = feature.geometry.coordinates;
      return void openCluster(map, Number(feature.properties.cluster_id), [lng, lat]).catch((error: unknown) => console.warn("The group of plots could not be opened", error));
    }
    if (feature) return onSelect(String(feature.properties.id));
    onPlace([event.lngLat.lng, event.lngLat.lat]);
  });
  for (const layer of [SPOT_FILL, CITY_POINTS, CITY_CLUSTERS]) {
    map.on("mouseenter", layer, () => { map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", layer, () => { map.getCanvas().style.cursor = ""; });
  }
}
