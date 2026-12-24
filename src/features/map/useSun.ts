"use client";

import { useMemo, useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { clockAt, momentOfDay, type Season, seasonDate, shadedShare, shadeOnPlot, shadowOf, sunAt } from "./sun";

const MIDDAY = 0.5;
const SMALLEST_SHAPE = 3;
/** The day is drawn as this many bars. */
export const PARTS_OF_DAY = 24;

function shadowsAt(plot: Plot, neighbours: Neighbour[], moment: Date) {
  const sun = sunAt(moment, plot.center);
  return neighbours.map((neighbour) => shadowOf(neighbour, sun, plot.bearingDeg)).filter((shadow) => shadow !== null);
}

/** The sun over the plot: at the chosen time, and through the whole day. */
export function useSun(plot: Plot | null, neighbours: Neighbour[]) {
  const [season, setSeason] = useState<Season>("today");
  const [share, setShare] = useState(MIDDAY);
  const [today] = useState(() => new Date());
  const day = useMemo(() => {
    if (!plot) return [];
    const date = seasonDate(season, today);
    return Array.from({ length: PARTS_OF_DAY }, (_, part) =>
      1 - shadedShare(plot, shadowsAt(plot, neighbours, momentOfDay(date, plot.center, (part + 0.5) / PARTS_OF_DAY))));
  }, [plot, neighbours, season, today]);
  const now = useMemo(() => {
    if (!plot) return { shade: [], clock: "", sunny: 1 };
    const moment = momentOfDay(seasonDate(season, today), plot.center, share);
    const shadows = shadowsAt(plot, neighbours, moment);
    const shade = shadows.map((shadow) => shadeOnPlot(shadow, plot)).filter(({ length }) => length >= SMALLEST_SHAPE);
    return { shade, clock: clockAt(moment, plot.center), sunny: 1 - shadedShare(plot, shadows) };
  }, [plot, neighbours, season, share, today]);
  return { ...now, day, season, setSeason, share, setShare };
}
