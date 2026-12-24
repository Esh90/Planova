"use client";

import { type Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./worker";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Neighbour, Plot, Vec2 } from "@/core/contracts";
import { classNames } from "@/ui";
import { visitCity } from "./cityTour";
import { type LngLat, planToLngLat } from "./geo";
import { openMap } from "./openMap";
import { trackPlotPointer } from "./plotPointer";
import { drawNeighbours, drawPlot, drawSun } from "./plotLayers";
import { type Camera, showHills } from "./scenery";
import type { Sun } from "./sun";

const PLOT_VIEW = { zoom: 18.6, pitch: 50 }, SMALL_PLOT_VIEW = { zoom: 18, pitch: 36 };
const EXPLORE_VIEW = { pitch: 40, zoom: 15, duration: 1500 };
const FLIGHT_MS = 4500;
const ROAD_LABEL_OFFSET = -2.5;
/** The panel covers the right of the map on a wide screen, so the plot is centred in what is left. */
const WIDE_SCREEN = 1024, PANEL_WIDTH = 416;

interface PlotMapProps {
  plot: Plot | null;
  neighbours: Neighbour[];
  shadows: Vec2[][];
  sun: Sun | null;
  /** A city to circle above before a plot is chosen. */
  tour: Camera | null;
  selectedId: string | null;
  /** Changes when the camera should fly to the plot. */
  flyKey: number;
  onPlace: (position: LngLat) => void;
  onSelectNeighbour: (id: string | null) => void;
  onError: () => void;
  /** Satellite images were refused, so the street map is shown instead. */
  onSatelliteOff: () => void;
}

export function PlotMap({ plot, neighbours, shadows, sun, tour, selectedId, flyKey, onPlace, onSelectNeighbour, onError, onSatelliteOff }: PlotMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const labels = useRef<string[]>([]);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const place = useEffectEvent(onPlace);
  const select = useEffectEvent(onSelectNeighbour);
  const reportError = useEffectEvent(onError);
  const reportSatelliteOff = useEffectEvent(onSatelliteOff);
  const currentPlot = useEffectEvent(() => plot);
  const firstView = useEffectEvent((): Camera => (plot
    ? { center: [plot.center.lng, plot.center.lat], ...PLOT_VIEW, zoom: PLOT_VIEW.zoom - 1, bearing: plot.bearingDeg }
    : tour ?? { center: [73.05, 33.7], zoom: 12, pitch: 0, bearing: 0 }));

  useEffect(() => {
    if (!container.current) return;
    const instance = openMap({
      container: container.current, camera: firstView(), onError: () => reportError(), onSatelliteOff: () => reportSatelliteOff(),
      onReady: (ready, names) => {
        labels.current = names;
        trackPlotPointer(ready, { getPlot: () => currentPlot(), onPlace: (p) => place(p), onSelect: (id) => select(id) });
        setMap(ready);
      },
    });
    return () => { setMap(null); instance.remove(); };
  }, []);

  useEffect(() => { if (map) drawPlot(map, plot); }, [map, plot]);
  useEffect(() => { if (map) drawNeighbours(map, plot, neighbours, selectedId); }, [map, plot, neighbours, selectedId]);
  useEffect(() => { if (map) drawSun(map, plot, shadows, sun); }, [map, plot, shadows, sun]);

  useEffect(() => {
    if (!map || !container.current) return;
    labels.current.forEach((id) => map.setLayoutProperty(id, "visibility", tour ? "none" : "visible"));
    // The tour is a view to look at, so a tap can't place a plot by accident.
    map.getCanvasContainer().style.pointerEvents = tour ? "none" : "";
    if (!tour) return;
    showHills(map, true);
    const leave = visitCity(map, container.current, tour);
    return () => { leave(); map.once("moveend", () => showHills(map, false)); };
  }, [map, tour]);

  useEffect(() => {
    if (!map || !plot) return;
    const label = document.createElement("span");
    label.className = "rounded bg-sand-500 px-2 py-0.5 text-xs font-bold text-navy-900";
    label.textContent = "Road side";
    const marker = new Marker({ element: label }).setLngLat(planToLngLat(plot, [plot.width / 2, ROAD_LABEL_OFFSET])).addTo(map);
    return () => { marker.remove(); };
  }, [map, plot]);

  const flyToPlot = useEffectEvent(() => {
    if (!map || !plot) return;
    // The panel has just opened, and on a phone that makes the map smaller.
    map.resize();
    const wide = innerWidth >= WIDE_SCREEN, right = wide ? PANEL_WIDTH : 0;
    map.flyTo({ center: [plot.center.lng, plot.center.lat], ...(wide ? PLOT_VIEW : SMALL_PLOT_VIEW), bearing: plot.bearingDeg, maxDuration: FLIGHT_MS, padding: { right, left: 0, top: 0, bottom: 0 } });
  });
  useEffect(() => { if (flyKey > 0) flyToPlot(); }, [map, flyKey]);

  const lookAround = useEffectEvent(() => { if (map && !plot) map.easeTo(EXPLORE_VIEW); });
  const exploring = tour === null;
  useEffect(() => { if (exploring) lookAround(); }, [exploring]);

  return (
    <div className={classNames("h-full w-full overflow-hidden bg-navy-900", tour && "[&_.maplibregl-ctrl-top-left]:hidden")}>
      <div ref={container} className="h-full w-full transition-opacity duration-500 [&_.maplibregl-ctrl-attrib]:font-[inherit] [&_.maplibregl-ctrl-attrib]:text-[10px]" role="region" aria-label="Map for placing your plot" />
    </div>
  );
}
