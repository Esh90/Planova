"use client";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { Neighbour, type Plot } from "@/core/contracts";
import { lngLatToPlan, planToLngLat } from "./geo";

const WAIT_MS = 450;
/** Buildings were fetched around a point; they still describe the ground this far from it, in metres. */
const STILL_COVERED = 40;
const METRES_PER_DEGREE = 111_320;
const metresApart = (a: Plot["center"], b: Plot["center"]) =>
  Math.hypot((a.lat - b.lat) * METRES_PER_DEGREE, (a.lng - b.lng) * METRES_PER_DEGREE * Math.cos((a.lat * Math.PI) / 180));
const Answer = z.object({
  neighbours: z.array(Neighbour), origin: z.enum(["mapped", "typical"]),
  /** Every mapped building nearby, as longitude and latitude, for checking the plot stands on open land. */
  buildings: z.array(z.array(z.tuple([z.number(), z.number()]))).default([]),
  /** Parks, sports grounds, helipads, schools and other land that is not for houses. */
  publicLand: z.array(z.object({ kind: z.string(), outline: z.array(z.tuple([z.number(), z.number()])) })).default([]),
  /** Areas mapped as residential, where houses may be built. */
  residential: z.array(z.array(z.tuple([z.number(), z.number()]))).default([]),
  /** How far around the plot the buildings are known, in metres. */
  reach: z.number().default(60),
});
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
    neighbours, failed, origin: found?.origin ?? null,
    /** Null until buildings around the plot's current spot are known, so a moved plot is never judged on old ground. */
    buildings: plot && found && metresApart(found.plot.center, plot.center) <= STILL_COVERED ? found.buildings : null,
    publicLand: plot && found && metresApart(found.plot.center, plot.center) <= STILL_COVERED ? found.publicLand : null,
    residential: plot && found && metresApart(found.plot.center, plot.center) <= STILL_COVERED ? found.residential : null,
    reach: found?.reach ?? 0, loading: plot !== null && !failed && found?.plot !== plot,
    setFloors: (id: string, count: number) => setFloors((current) => ({ ...current, [id]: count })),
    remove: (id: string) => setRemoved((current) => [...current, id]),
  };
}
