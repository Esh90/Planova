"use client";

import { useEffect, useState } from "react";
import type { Plot } from "@/core/contracts";
import { type Road, RoadList } from "./roadList";

const WAIT_MS = 300;
/** About 100 m, so moving the plot a little doesn't ask again. */
const GRID_DECIMALS = 3;
const NONE: Road[] = [];

/** The roads around the plot. Without them the plot can still be placed by hand. */
export function useRoads(center: Plot["center"] | null) {
  const [found, setFound] = useState<{ key: string; roads: Road[]; failed?: boolean } | null>(null);
  const key = center && `${center.lat.toFixed(GRID_DECIMALS)},${center.lng.toFixed(GRID_DECIMALS)}`;

  useEffect(() => {
    if (!key) return;
    const [lat, lng] = key.split(",").map(Number);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/roads", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lat, lng }), signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Roads answered ${response.status}`);
        setFound({ key, roads: RoadList.parse(await response.json()) });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn("The roads could not be loaded", error);
        setFound({ key, roads: NONE, failed: true });
      }
    }, WAIT_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key]);

  const ready = found !== null && found.key === key;
  /** True when the roads could not be loaded, so the plot can't be checked against them. */
  return { roads: ready ? found.roads : NONE, ready, failed: ready && Boolean(found.failed) };
}
