import type { Map as MapLibreMap } from "maplibre-gl";
import type { LngLat } from "./geo";
import { NEIGHBOUR_FILL, PLOT_FILL, SPOT_FILL } from "./plotLayers";

interface PointerActions {
  /** Look for plots around a tapped place. */
  onPlace: (position: LngLat) => void;
  onSelect: (neighbourId: string) => void;
  onChooseSpot: (spotId: string) => void;
}

/**
 * Tap a plot on offer to choose it, a neighbour to set its floors, or anywhere else to look for plots
 * there. Plots can't be dragged: real plots stay where they are.
 */
export function trackPlotPointer(map: MapLibreMap, { onPlace, onSelect, onChooseSpot }: PointerActions): void {
  map.on("click", (event) => {
    const [feature] = map.queryRenderedFeatures(event.point, { layers: [SPOT_FILL, PLOT_FILL, NEIGHBOUR_FILL] });
    if (feature?.layer.id === PLOT_FILL) return;
    if (feature?.layer.id === SPOT_FILL) return onChooseSpot(String(feature.properties.id));
    if (feature) return onSelect(String(feature.properties.id));
    onPlace([event.lngLat.lng, event.lngLat.lat]);
  });
  map.on("mouseenter", SPOT_FILL, () => { map.getCanvas().style.cursor = "pointer"; });
  map.on("mouseleave", SPOT_FILL, () => { map.getCanvas().style.cursor = ""; });
}
