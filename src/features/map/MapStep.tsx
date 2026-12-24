"use client";

import { useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { Button, Icon, Notice, Panel, Stage } from "@/ui";
import { AddressSearch } from "./AddressSearch";
import { hasSatellite } from "./basemap";
import { CityIntro } from "./CityIntro";
import { CITIES } from "./cityTour";
import { DEMO_PLOT } from "./demoPlot";
import type { LngLat } from "./geo";
import { NeighbourEditor } from "./NeighbourEditor";
import { PlotControls } from "./PlotControls";
import { PlotMap } from "./PlotMap";
import { PLOT_PRESETS } from "./plotSizes";
import { SunBar } from "./SunBar";
import { useNeighbours } from "./useNeighbours";
import { useSun } from "./useSun";

interface MapStepProps {
  initialPlot: Plot | null;
  /** An address typed on the landing page. */
  find?: string;
  onConfirm: (plot: Plot, neighbours: Neighbour[]) => void;
}

const [DEFAULT_SIZE] = PLOT_PRESETS;

/** Step 1: find the plot, place it, turn it and set its size. */
export function MapStep({ initialPlot, find, onConfirm }: MapStepProps) {
  const [plot, setPlot] = useState<Plot | null>(initialPlot);
  const [flyKey, setFlyKey] = useState(initialPlot ? 1 : 0);
  const [mapFailed, setMapFailed] = useState(false);
  const [satelliteOff, setSatelliteOff] = useState(!hasSatellite);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { neighbours, origin, loading, failed, setFloors, remove } = useNeighbours(plot);
  const [city, setCity] = useState(0);
  const [touring, setTouring] = useState(!initialPlot);
  const sun = useSun(plot, neighbours);
  const selected = neighbours.find(({ id }) => id === selectedId);

  const moveTo = ([lng, lat]: LngLat, address?: string) =>
    setPlot((current) => ({
      width: DEFAULT_SIZE.width, depth: DEFAULT_SIZE.depth, bearingDeg: 0, ...current, center: { lat, lng }, address: address ?? current?.address,
    }));
  const jumpTo = (position: LngLat, address: string) => { setTouring(false); moveTo(position, address); setFlyKey((key) => key + 1); };
  const showDemo = () => { setTouring(false); setPlot(DEMO_PLOT); setFlyKey((key) => key + 1); };
  const place = (position: LngLat) => { if (!plot) setFlyKey((key) => key + 1); moveTo(position); };

  const panel = (
      <Panel title={plot ? "Your plot" : "Tap your plot"} intro={plot ? undefined : "Zoom in and tap the place on the map, or search for the address."}
        footer={plot && <Button variant="primary" className="w-full" disabled={loading} onClick={() => onConfirm(plot, neighbours)}>Use this plot<Icon name="arrowRight" /></Button>}>
        <AddressSearch onChoose={({ position, label }) => jumpTo(position, label)} />
        {satelliteOff && <Notice>Satellite images are off right now, so you see a street map. You can still place your plot.</Notice>}
        {mapFailed && <Notice>Part of the map didn&apos;t load. You can still place your plot.</Notice>}
        {selected && (
          <NeighbourEditor neighbour={selected} onFloors={(floors) => setFloors(selected.id, floors)}
            onRemove={() => remove(selected.id)} onClose={() => setSelectedId(null)} />
        )}
        {plot && (
          <>
            <div className="lg:hidden"><SunBar sun={sun} loading={loading} /></div>
            <PlotControls plot={plot} onChange={(change) => setPlot({ ...plot, ...change })} />
            <div className="space-y-1 text-sm leading-relaxed text-navy-400" aria-live="polite">
              <p>Drag the plot on the map to move it.</p>
              <p>{loading ? "Looking for your neighbours…" : `${neighbours.length} neighbour buildings. Heights are estimated. Tap a building to correct it.`}</p>
            </div>
            {origin === "typical" && !loading && <Notice>We couldn&apos;t find mapped buildings here, so we added typical houses around you. Tap one to change or remove it.</Notice>}
            {failed && <Notice>We couldn&apos;t load your neighbours. You can continue without them.</Notice>}
          </>
        )}
        <p className="text-xs text-navy-400">Planova doesn&apos;t check who owns the land or your local building rules.</p>
      </Panel>
  );

  return (
    <Stage bleed panel={touring ? undefined : panel}>
      <PlotMap plot={plot} neighbours={neighbours} shadows={sun.shadows} sun={sun.sun} tour={touring ? CITIES[city].camera : null} selectedId={selectedId} flyKey={flyKey}
        onPlace={place} onSelectNeighbour={setSelectedId} onError={() => setMapFailed(true)} onSatelliteOff={() => setSatelliteOff(true)} />
      {touring && (
        <CityIntro city={city} onCity={setCity} onExplore={() => setTouring(false)} onDemo={showDemo}>
          <AddressSearch large startWith={find} onChoose={({ position, label }) => jumpTo(position, label)} />
        </CityIntro>
      )}
      {plot && <div className="absolute bottom-10 left-5 right-[27.5rem] hidden lg:block"><div className="mx-auto max-w-2xl"><SunBar sun={sun} loading={loading} /></div></div>}
    </Stage>
  );
}
