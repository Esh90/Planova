"use client";

import { useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { samplePlot } from "@/core/fixtures";
import { Button, Notice } from "@/ui";
import { AddressSearch } from "./AddressSearch";
import { hasSatellite } from "./basemap";
import type { LngLat } from "./geo";
import { PlotControls } from "./PlotControls";
import { PlotMap } from "./PlotMap";
import { PLOT_PRESETS } from "./plotSizes";

interface MapStepProps {
  initialPlot: Plot | null;
  onConfirm: (plot: Plot, neighbours: Neighbour[]) => void;
}

const [DEFAULT_SIZE] = PLOT_PRESETS;
const NO_NEIGHBOURS: Neighbour[] = [];

/** Step 1: find the plot, place it, turn it and set its size. */
export function MapStep({ initialPlot, onConfirm }: MapStepProps) {
  const [plot, setPlot] = useState<Plot | null>(initialPlot);
  const [flyKey, setFlyKey] = useState(initialPlot ? 1 : 0);
  const [mapFailed, setMapFailed] = useState(false);

  const moveTo = ([lng, lat]: LngLat, address?: string) =>
    setPlot((current) => ({
      width: DEFAULT_SIZE.width, depth: DEFAULT_SIZE.depth, bearingDeg: 0, ...current, center: { lat, lng }, address: address ?? current?.address,
    }));
  const jumpTo = (position: LngLat, address: string) => { moveTo(position, address); setFlyKey((key) => key + 1); };
  const place = (position: LngLat) => { if (!plot) setFlyKey((key) => key + 1); moveTo(position); };

  return (
    <div className="grid h-full min-h-0 grid-rows-[minmax(18rem,1fr)_auto] lg:grid-cols-[1fr_24rem] lg:grid-rows-1">
      <PlotMap plot={plot} neighbours={NO_NEIGHBOURS} selectedId={null} flyKey={flyKey}
        onPlace={place} onSelectNeighbour={() => undefined} onError={() => setMapFailed(true)} />
      <aside className="space-y-6 overflow-y-auto border-navy-100 bg-sand-50 p-5 lg:border-l">
        <h1 className="text-2xl font-bold">Choose your plot</h1>
        <AddressSearch onChoose={({ position, label }) => jumpTo(position, label)} />
        {!hasSatellite && <Notice>Satellite images are off right now, so you see a street map. Everything else works.</Notice>}
        {mapFailed && <Notice>Part of the map didn&apos;t load. You can still place your plot.</Notice>}
        {plot ? (
          <>
            <PlotControls plot={plot} onChange={(change) => setPlot({ ...plot, ...change })} />
            <p className="text-sm text-navy-400">Drag the plot on the map to move it.</p>
            <Button variant="primary" className="w-full" onClick={() => onConfirm(plot, NO_NEIGHBOURS)}>Use this plot</Button>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-navy-400">Search for your address, or zoom in and tap your plot on the map.</p>
            <Button onClick={() => jumpTo([samplePlot.center.lng, samplePlot.center.lat], "Demo area")}>Show me the demo area</Button>
          </div>
        )}
        <p className="text-xs text-navy-400">Planova doesn&apos;t check who owns the land or your local building rules.</p>
      </aside>
    </div>
  );
}
