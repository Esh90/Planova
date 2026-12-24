"use client";

import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { basemapStyle, ESRI_CREDIT, hasSatellite, STREET_MAP } from "./basemap";
import { type LngLat, planToLngLat } from "./geo";
import { trackPlotPointer } from "./plotPointer";
import { addPlotLayers, drawNeighbours, drawPlot } from "./plotLayers";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

const WORLD_VIEW = { center: [40, 25] as LngLat, zoom: 1.6 };
const PLOT_VIEW = { zoom: 18.6, pitch: 45 };
const ROAD_LABEL_OFFSET = -2.5;

interface PlotMapProps {
  plot: Plot | null;
  neighbours: Neighbour[];
  selectedId: string | null;
  /** Changes when the camera should fly to the plot. */
  flyKey: number;
  onPlace: (position: LngLat) => void;
  onSelectNeighbour: (id: string | null) => void;
  onError: () => void;
  /** Satellite images were refused, so the street map is shown instead. */
  onSatelliteOff: () => void;
}

export function PlotMap({ plot, neighbours, selectedId, flyKey, onPlace, onSelectNeighbour, onError, onSatelliteOff }: PlotMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const place = useEffectEvent(onPlace);
  const select = useEffectEvent(onSelectNeighbour);
  const reportError = useEffectEvent(onError);
  const reportSatelliteOff = useEffectEvent(onSatelliteOff);
  const currentPlot = useEffectEvent(() => plot);

  useEffect(() => {
    if (!container.current) return;
    const instance = new MapLibreMap({
      container: container.current, style: basemapStyle(), ...WORLD_VIEW, maxPitch: 60,
      attributionControl: { compact: false, customAttribution: hasSatellite ? ESRI_CREDIT : undefined },
    });
    instance.addControl(new NavigationControl({ visualizePitch: true }), "top-right");
    // Not "load": that waits for every map picture, so one slow picture would block placing a plot.
    instance.once("style.load", () => {
      addPlotLayers(instance);
      trackPlotPointer(instance, { getPlot: () => currentPlot(), onPlace: (p) => place(p), onSelect: (id) => select(id) });
      setMap(instance);
    });
    let waitingForSatellite = hasSatellite;
    instance.once("style.load", () => { waitingForSatellite = false; });
    instance.on("error", () => {
      if (!waitingForSatellite) return reportError();
      waitingForSatellite = false;
      reportSatelliteOff();
      instance.setStyle(STREET_MAP);
    });
    return () => { setMap(null); instance.remove(); };
  }, []);

  useEffect(() => { if (map) drawPlot(map, plot); }, [map, plot]);
  useEffect(() => { if (map) drawNeighbours(map, plot, neighbours, selectedId); }, [map, plot, neighbours, selectedId]);

  useEffect(() => {
    if (!map || !plot) return;
    const label = document.createElement("span");
    label.className = "rounded bg-sand-500 px-2 py-0.5 text-xs font-bold text-navy-900";
    label.textContent = "Road side";
    const marker = new Marker({ element: label }).setLngLat(planToLngLat(plot, [plot.width / 2, ROAD_LABEL_OFFSET])).addTo(map);
    return () => { marker.remove(); };
  }, [map, plot]);

  const flyToPlot = useEffectEvent(() => {
    if (map && plot) map.flyTo({ center: [plot.center.lng, plot.center.lat], ...PLOT_VIEW, bearing: plot.bearingDeg, duration: 2500 });
  });
  useEffect(() => { if (flyKey > 0) flyToPlot(); }, [map, flyKey]);

  return <div ref={container} className="h-full w-full" role="region" aria-label="Map for placing your plot" />;
}
