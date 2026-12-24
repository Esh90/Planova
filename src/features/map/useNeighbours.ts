"use client";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Neighbour, type Plot } from "@/core/contracts";
import { lngLatToPlan, planToLngLat } from "./geo";

const WAIT_MS = 450;
const Answer = z.object({ neighbours: z.array(Neighbour), origin: z.enum(["mapped", "typical"]) });
type Found = z.infer<typeof Answer> & { plot: Plot };

/** Buildings stay where they are on the ground while the plot moves or turns. */
const reproject = (neighbours: Neighbour[], from: Plot, to: Plot): Neighbour[] =>
  from === to ? neighbours : neighbours.map((n) => ({ ...n, footprint: n.footprint.map((point) => lngLatToPlan(to, planToLngLat(from, point))) }));

/** The buildings around the plot, with the user's own corrections on top. */
export function useNeighbours(plot: Plot | null) {
  const [found, setFound] = useState<Found | null>(null);
  const [failed, setFailed] = useState(false);
  const [floors, setFloors] = useState<Record<string, number>>({});
  const [removed, setRemoved] = useState<string[]>([]);

  useEffect(() => {
    if (!plot) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/neighbours", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(plot), signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Neighbours answered ${response.status}`);
        setFound({ ...Answer.parse(await response.json()), plot });
        setFailed(false);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.warn("Neighbours could not be loaded", error);
        setFailed(true);
      }
    }, WAIT_MS);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [plot]);

  const neighbours = useMemo(() => {
    if (!plot || !found) return [];
    return reproject(found.neighbours, found.plot, plot).filter(({ id }) => !removed.includes(id)).map((neighbour): Neighbour =>
      (floors[neighbour.id] ? { ...neighbour, floors: floors[neighbour.id], floorsSource: "user" } : neighbour));
  }, [plot, found, floors, removed]);

  return {
    neighbours, failed, origin: found?.origin ?? null, loading: plot !== null && !failed && found?.plot !== plot,
    setFloors: (id: string, count: number) => setFloors((current) => ({ ...current, [id]: count })),
    remove: (id: string) => setRemoved((current) => [...current, id]),
  };
}
