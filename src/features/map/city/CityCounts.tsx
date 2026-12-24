"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useState } from "react";
import type { LngLat } from "../geo";
import { MapPin } from "../MapPin";
import { CITY_CLUSTERS } from "./cityLayers";

interface Count { id: number; position: LngLat; label: string }

/** At most this many counts are written on the map at once; more would only crowd it. */
const MOST = 250;

function countsInView(map: MapLibreMap): Count[] {
  const seen = new Map<number, Count>();
  // Only the groups drawn now: the source also keeps groups of other zoom levels. One can show in two map tiles; it is written once.
  for (const feature of map.queryRenderedFeatures({ layers: [CITY_CLUSTERS] })) {
    const id = Number(feature.properties.cluster_id);
    if (seen.has(id) || feature.geometry.type !== "Point") continue;
    const position = feature.geometry.coordinates as LngLat;
    seen.set(id, { id, position, label: String(feature.properties.point_count_abbreviated) });
    if (seen.size === MOST) break;
  }
  return [...seen.values()];
}

/** The number of vacant plots in each group of markers. The map has no lettering of its own, so the numbers are page text. */
export function CityCounts({ map }: { map: MapLibreMap }) {
  const [counts, setCounts] = useState<Count[]>([]);
  useEffect(() => {
    // "idle" comes once the map has stopped and every group at the new zoom is worked out.
    const update = () => setCounts(countsInView(map));
    update();
    map.on("idle", update);
    return () => { map.off("idle", update); };
  }, [map]);
  return counts.map(({ id, position, label }) => (
    <MapPin key={id} map={map} position={position}>
      <span aria-hidden className="pointer-events-none block text-[12px] font-bold text-navy-950">{label}</span>
    </MapPin>
  ));
}
