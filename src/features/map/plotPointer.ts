import type { Map as MapLibreMap, MapMouseEvent, MapTouchEvent } from "maplibre-gl";
import type { Plot } from "@/core/contracts";
import type { LngLat } from "./geo";
import { NEIGHBOUR_BLOCKS, PLOT_FILL } from "./plotLayers";

interface PointerActions {
  getPlot: () => Plot | null;
  onPlace: (position: LngLat) => void;
  onSelect: (neighbourId: string | null) => void;
}

/** Tap a neighbour to select it, tap the ground to place the plot, drag the plot to move it. */
export function trackPlotPointer(map: MapLibreMap, { getPlot, onPlace, onSelect }: PointerActions): void {
  map.on("click", (event) => {
    const [feature] = map.queryRenderedFeatures(event.point, { layers: [NEIGHBOUR_BLOCKS, PLOT_FILL] });
    if (feature?.layer.id === PLOT_FILL) return;
    if (feature) return onSelect(String(feature.properties.id));
    onSelect(null);
    if (!getPlot()) onPlace([event.lngLat.lng, event.lngLat.lat]);
  });

  const startDrag = (start: MapMouseEvent | MapTouchEvent) => {
    const plot = getPlot();
    if (!plot || ("points" in start && start.points.length > 1)) return;
    start.preventDefault();
    const offset = { lng: plot.center.lng - start.lngLat.lng, lat: plot.center.lat - start.lngLat.lat };
    const move = ({ lngLat }: MapMouseEvent | MapTouchEvent) => onPlace([lngLat.lng + offset.lng, lngLat.lat + offset.lat]);
    map.on("mousemove", move);
    map.on("touchmove", move);
    const stop = () => {
      map.off("mousemove", move);
      map.off("touchmove", move);
    };
    map.once("mouseup", stop);
    map.once("touchend", stop);
  };
  map.on("mousedown", PLOT_FILL, startDrag);
  map.on("touchstart", PLOT_FILL, startDrag);
  map.on("mouseenter", PLOT_FILL, () => { map.getCanvas().style.cursor = "move"; });
  map.on("mouseleave", PLOT_FILL, () => { map.getCanvas().style.cursor = ""; });
}
