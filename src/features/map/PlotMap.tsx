"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./worker";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Neighbour, Plot, Vec2 } from "@/core/contracts";
import type { Basemap } from "./basemap";
import { arriveAt, hide, lookAround, START } from "./flight";
import type { LngLat } from "./geo";
import { MapCredit } from "./MapCredit";
import { MapMarks } from "./MapMarks";
import { showSatellite } from "./mapStyle";
import { MapTools } from "./MapTools";
import { openMap } from "./openMap";
import { CityCounts } from "./city/CityCounts";
import type { CityPlace } from "./city/cityData";
import { drawCityPlots, drawPlace, showLandUse } from "./city/cityLayers";
import { drawNeighbours, drawPlot, drawShade, drawSpots } from "./plotLayers";
import type { PlotSpot } from "./plotFinder";
import { SpotMarkers } from "./SpotMarkers";
import { trackPlotPointer } from "./plotPointer";
import type { Road } from "./roadList";

interface PlotMapProps {
  basemap: Basemap;
  plot: Plot | null;
  neighbours: Neighbour[];
  roads: Road[];
  shade: Vec2[][];
  /** The opening screen covers the map, which loads behind it. */
  opening: boolean;
  selectedId: string | null;
  /** Changes when the camera should go to the plot. "far" fades to the new area first. */
  trip: { key: number; far: boolean };
  /** The last trip that ended. Whatever rests on the map waits for that. */
  reached: number;
  /** The map is drawn and rests on the plot. */
  onReached: (trip: number) => void;
  hasTools: boolean;
  onPlace: (position: LngLat) => void;
  onSelectNeighbour: (id: string) => void;
  onError: () => void;
  /** The plot stands on a building or a road. */
  blocked?: boolean;
  /** Where the camera goes: the chosen plot, or the area being looked at. */
  focus: Plot | null;
  /** Plots on offer, and the one chosen. */
  spots: PlotSpot[];
  chosenId: string | null;
  onChooseSpot: (spot: PlotSpot) => void;
  /** Every vacant plot of the chosen size in Islamabad, as markers that group when far away; null elsewhere. */
  cityPlots: GeoJSON.FeatureCollection | null;
  onChooseCityPlot: (index: number) => void;
  /** Colour the map by what the land is used for. */
  landUse: boolean;
  /** The sector or society searched for, outlined in red; framed whole when `frame` is set. */
  searched: CityPlace | null;
  frame: [number, number, number, number] | null;
}

/** The street map already has its street names. */
const NO_ROADS: Road[] = [];

export function PlotMap({ basemap, plot, neighbours, roads, shade, opening, selectedId, trip, reached, onReached, hasTools, onPlace, onSelectNeighbour, onError, blocked = false, focus, spots, chosenId, onChooseSpot, cityPlots, onChooseCityPlot, landUse, searched, frame }: PlotMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [satellite, setSatellite] = useState(basemap.satellite !== null);
  const place = useEffectEvent(onPlace);
  const select = useEffectEvent(onSelectNeighbour);
  const reportError = useEffectEvent(onError);
  const reach = useEffectEvent(onReached);
  const chooseCityPlot = useEffectEvent(onChooseCityPlot);
  const chooseSpot = useEffectEvent((id: string) => { const spot = spots.find((s) => s.id === id); if (spot) onChooseSpot(spot); });

  useEffect(() => {
    if (!container.current) return;
    const instance = openMap({
      container: container.current, basemap, camera: START, onError: () => reportError(),
      onReady: (ready) => {
        trackPlotPointer(ready, { onPlace: (position) => place(position), onSelect: (id) => select(id), onChooseSpot: (id) => chooseSpot(id), onChooseCityPlot: (index) => chooseCityPlot(index) });
        setMap(ready);
      },
    });
    if (!instance) return;
    hide(instance);
    return () => { setMap(null); instance.remove(); };
  }, [basemap]);

  useEffect(() => { if (map) drawPlot(map, plot, blocked); }, [map, plot, blocked]);
  useEffect(() => { if (map) drawNeighbours(map, plot, neighbours, selectedId); }, [map, plot, neighbours, selectedId]);
  useEffect(() => { if (map) drawShade(map, plot, shade); }, [map, plot, shade]);
  useEffect(() => { if (map) drawSpots(map, spots, chosenId); }, [map, spots, chosenId]);
  useEffect(() => { if (map) drawCityPlots(map, cityPlots ?? { type: "FeatureCollection", features: [] }); }, [map, cityPlots]);
  useEffect(() => { if (map) showLandUse(map, landUse); }, [map, landUse]);
  useEffect(() => { if (map) drawPlace(map, searched); }, [map, searched]);

  useEffect(() => {
    if (map && basemap.satellite) showSatellite(map, satellite);
  }, [map, basemap, satellite]);

  const explore = useEffectEvent(() => (map && !focus ? lookAround(map) : undefined));
  useEffect(() => (opening ? undefined : explore()), [map, opening]);

  const go = useEffectEvent(() => (map && focus ? arriveAt(map, focus, trip.far, () => reach(trip.key), frame ?? undefined) : undefined));
  useEffect(() => (trip.key > 0 ? go() : undefined), [map, trip.key]);

  return (
    <>
      <div ref={container} inert={opening} role="region" aria-label="Map for placing your plot" className="absolute! inset-0 bg-navy-900 font-[inherit]!" />
      {satellite && <div className="pointer-events-none absolute inset-0 bg-radial-[120%_110%_at_58%_45%] from-transparent from-45% to-navy-900/40" />}
      {map && plot && reached === trip.key && <MapMarks key={trip.key} map={map} plot={plot} neighbours={neighbours} roads={satellite ? roads : NO_ROADS} selectedId={selectedId} onSelect={onSelectNeighbour} />}
      {map && cityPlots && <CityCounts map={map} />}
      {map && reached === trip.key && <SpotMarkers map={map} spots={spots} chosenId={chosenId} onChoose={onChooseSpot} />}
      {map && hasTools && <MapTools map={map} satellite={satellite} canSwitch={basemap.satellite !== null} onSatellite={setSatellite} />}
      {!opening && <MapCredit map={map} basemap={basemap} onLight={!satellite} />}
    </>
  );
}
