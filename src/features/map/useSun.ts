"use client";

import { useMemo, useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { clockAt, momentOfDay, type Season, seasonDate, shadedShare, shadowOf, sunAt } from "./sun";

const MORNING = 0.25;

/** The sun over the plot for the chosen time of day, and the shadows of the neighbours. */
export function useSun(plot: Plot | null, neighbours: Neighbour[]) {
  const [season, setSeason] = useState<Season>("today");
  const [share, setShare] = useState(MORNING);
  const [today] = useState(() => new Date());
  const light = useMemo(() => {
    if (!plot) return { sun: null, shadows: [], clock: "", shaded: 0 };
    const moment = momentOfDay(seasonDate(season, today), plot.center, share);
    const sun = sunAt(moment, plot.center);
    const shadows = neighbours.map((neighbour) => shadowOf(neighbour, sun, plot.bearingDeg)).filter((shadow) => shadow !== null);
    return { sun, shadows, clock: clockAt(moment, plot.center), shaded: shadedShare(plot, shadows) };
  }, [plot, neighbours, season, share, today]);
  return { ...light, season, setSeason, share, setShare };
}
