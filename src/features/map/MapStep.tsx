"use client";

import { useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { Button, Icon, Notice, Panel } from "@/ui";
import { AddressSearch } from "./AddressSearch";
import { hasSatellite } from "./basemap";
import { DEMO_PLOT } from "./demoPlot";
import type { LngLat } from "./geo";
import { NeighbourEditor } from "./NeighbourEditor";
import { PlotControls } from "./PlotControls";
import { PlotMap } from "./PlotMap";
import { PLOT_PRESETS } from "./plotSizes";
import { useNeighbours } from "./useNeighbours";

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
  const selected = neighbours.find(({ id }) => id === selectedId);

  const moveTo = ([lng, lat]: LngLat, address?: string) =>
    setPlot((current) => ({
      width: DEFAULT_SIZE.width, depth: DEFAULT_SIZE.depth, bearingDeg: 0, ...current, center: { lat, lng }, address: address ?? current?.address,
    }));
  const jumpTo = (position: LngLat, address: string) => { moveTo(position, address); setFlyKey((key) => key + 1); };
  const showDemo = () => { setPlot(DEMO_PLOT); setFlyKey((key) => key + 1); };
  const place = (position: LngLat) => { if (!plot) setFlyKey((key) => key + 1); moveTo(position); };

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-1">
      <PlotMap plot={plot} neighbours={neighbours} selectedId={selectedId} flyKey={flyKey}
        onPlace={place} onSelectNeighbour={setSelectedId} onError={() => setMapFailed(true)} onSatelliteOff={() => setSatelliteOff(true)} />
      <Panel title="Choose your plot" intro={plot ? undefined : "Search for your address, or zoom in and tap your plot on the map."}
        footer={plot
          ? <Button variant="primary" className="w-full" disabled={loading} onClick={() => onConfirm(plot, neighbours)}>Use this plot<Icon name="arrowRight" /></Button>
          : <Button className="w-full" onClick={showDemo}>Show me the demo area</Button>}>
        <AddressSearch startWith={plot ? undefined : find} onChoose={({ position, label }) => jumpTo(position, label)} />
        {satelliteOff && <Notice>Satellite images are off right now, so you see a street map. You can still place your plot.</Notice>}
        {mapFailed && <Notice>Part of the map didn&apos;t load. You can still place your plot.</Notice>}
        {selected && (
          <NeighbourEditor neighbour={selected} onFloors={(floors) => setFloors(selected.id, floors)}
            onRemove={() => remove(selected.id)} onClose={() => setSelectedId(null)} />
        )}
        {plot && (
          <>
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
    </div>
  );
}
