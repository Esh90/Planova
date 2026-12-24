"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./worker";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Neighbour, Plot, Vec2 } from "@/core/contracts";
import type { Basemap } from "./basemap";
import { arriveAt, hide, lookAround, OPENING, showOpening } from "./flight";
import type { LngLat } from "./geo";
import { MapCredit } from "./MapCredit";
import { MapMarks } from "./MapMarks";
import { showSatellite } from "./mapStyle";
import { MapTools } from "./MapTools";
import { openMap } from "./openMap";
import { drawNeighbours, drawPlot, drawShade } from "./plotLayers";
import { trackPlotPointer } from "./plotPointer";
import type { Road } from "./roadList";

interface PlotMapProps {
  basemap: Basemap;
  plot: Plot | null;
  neighbours: Neighbour[];
  roads: Road[];
  shade: Vec2[][];
  /** The opening view, before anything is searched. */
  opening: boolean;
  selectedId: string | null;
  /** Changes when the camera should go to the plot. "far" fades to the new area first. */
  trip: { key: number; far: boolean };
  /** The last trip that ended, 0 for the opening view. Whatever rests on the map waits for that. */
  reached: number;
  /** The map is drawn and rests: on the opening view, or on the plot. */
  onReached: (trip: number) => void;
  hasTools: boolean;
  onPlace: (position: LngLat) => void;
  onSelectNeighbour: (id: string) => void;
  onError: () => void;
}

/** The street map already has its street names. */
const NO_ROADS: Road[] = [];

export function PlotMap({ basemap, plot, neighbours, roads, shade, opening, selectedId, trip, reached, onReached, hasTools, onPlace, onSelectNeighbour, onError }: PlotMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [satellite, setSatellite] = useState(basemap.satellite !== null);
  const place = useEffectEvent(onPlace);
  const select = useEffectEvent(onSelectNeighbour);
  const reportError = useEffectEvent(onError);
  const reach = useEffectEvent(onReached);
  const currentPlot = useEffectEvent(() => plot);

  useEffect(() => {
    if (!container.current) return;
    const instance = openMap({
      container: container.current, basemap, camera: OPENING, onError: () => reportError(),
      onReady: (ready) => {
        trackPlotPointer(ready, { getPlot: () => currentPlot(), onPlace: (position) => place(position), onSelect: (id) => select(id) });
        setMap(ready);
      },
    });
    hide(instance);
    return () => { setMap(null); instance.remove(); };
  }, [basemap]);

  useEffect(() => { if (map) drawPlot(map, plot); }, [map, plot]);
  useEffect(() => { if (map) drawNeighbours(map, plot, neighbours, selectedId); }, [map, plot, neighbours, selectedId]);
  useEffect(() => { if (map) drawShade(map, plot, shade); }, [map, plot, shade]);

  useEffect(() => {
    if (map && basemap.satellite) showSatellite(map, satellite);
  }, [map, basemap, satellite]);

  const explore = useEffectEvent(() => { if (map && !plot) lookAround(map); });
  useEffect(() => {
    if (!map) return;
    // The opening is a view to look at, so a tap can't place a plot by accident.
    map.getCanvasContainer().style.pointerEvents = opening ? "none" : "";
    if (opening) return showOpening(map, () => reach(0));
    explore();
  }, [map, opening]);

  const go = useEffectEvent(() => (map && plot ? arriveAt(map, plot, trip.far, () => reach(trip.key)) : undefined));
  useEffect(() => (trip.key > 0 ? go() : undefined), [map, trip.key]);

  return (
    <>
      <div ref={container} role="region" aria-label="Map for placing your plot" className="absolute! inset-0 bg-navy-900 font-[inherit]!" />
      {satellite && <div className="pointer-events-none absolute inset-0 bg-radial-[120%_110%_at_58%_45%] from-transparent from-45% to-navy-900/40" />}
      {map && plot && reached === trip.key && <MapMarks key={trip.key} map={map} plot={plot} neighbours={neighbours} roads={satellite ? roads : NO_ROADS} selectedId={selectedId} onSelect={onSelectNeighbour} />}
      {map && hasTools && <MapTools map={map} satellite={satellite} canSwitch={basemap.satellite !== null} onSatellite={setSatellite} />}
      <MapCredit map={map} basemap={basemap} placed={!opening} onLight={!satellite} />
    </>
  );
}
