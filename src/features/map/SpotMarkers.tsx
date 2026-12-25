"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useState } from "react";
import { classNames } from "@/ui";
import { formatFeet } from "@/ui/units";
import { FOCUS } from "./glass";
import { MapPin } from "./MapPin";
import type { PlotSpot } from "./plotFinder";

interface SpotMarkersProps { map: MapLibreMap; spots: PlotSpot[]; chosenId: string | null; onChoose: (spot: PlotSpot) => void }

/** Labels show from this zoom when there are many plots, such as a whole sector; a few always show. */
const LABEL_ZOOM = 17;
const FEW = 25;

/** A pin on every plot on offer, with its size, or its number for an official plot. Tap one to choose it. */
export function SpotMarkers({ map, spots, chosenId, onChoose }: SpotMarkersProps) {
  const [close, setClose] = useState(() => map.getZoom() >= LABEL_ZOOM);
  useEffect(() => {
    const update = () => setClose(map.getZoom() >= LABEL_ZOOM);
    map.on("zoomend", update);
    return () => { map.off("zoomend", update); };
  }, [map]);
  const shown = close || spots.length <= FEW ? spots : spots.filter(({ id }) => id === chosenId);
  return shown.map((spot) => {
    const chosen = spot.id === chosenId;
    const label = spot.official ? `Plot ${spot.number ?? ""}`.trim() : `${formatFeet(spot.plot.width)} × ${formatFeet(spot.plot.depth)}`;
    return (
      <MapPin key={spot.id} map={map} position={[spot.plot.center.lng, spot.plot.center.lat]}>
        <button type="button" onClick={() => onChoose(spot)} aria-pressed={chosen}
          className={classNames("-translate-y-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-lg transition-colors", FOCUS,
            chosen ? "bg-navy-900 text-white" : "bg-plot text-navy-950 hover:bg-white")}>
          {label}
        </button>
      </MapPin>
    );
  });
}
