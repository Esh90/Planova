"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { classNames, Icon } from "@/ui";
import { SEASONS } from "./sun";
import type { useSun } from "./useSun";

const DAY_MS = 9000;
const STEPS = 200;
const BUTTON = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-500";

/** Moves the sun over the real street, so you see when the neighbours shade the plot. */
export function SunBar({ sun, loading }: { sun: ReturnType<typeof useSun>; loading: boolean }) {
  const { season, setSeason, share, setShare, clock, shaded } = sun;
  const [playing, setPlaying] = useState(false);
  const move = useEffectEvent((elapsed: number) => {
    const next = share + elapsed / DAY_MS;
    setShare(Math.min(1, next));
    if (next >= 1) setPlaying(false);
  });

  useEffect(() => {
    if (!playing) return;
    let before = performance.now(), frame = 0;
    const tick = (now: number) => { move(now - before); before = now; frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const play = () => { if (!playing && share >= 1) setShare(0); setPlaying(!playing); };
  const percent = Math.round(shaded * 100);
  return (
    <section aria-label="Sun on your plot" className="rounded-2xl bg-navy-900/85 px-4 py-3 text-white shadow-2xl backdrop-blur-md lg:px-5 lg:py-4">
      <div className="flex items-center gap-4">
        <button type="button" onClick={play} aria-label={playing ? "Pause the day" : "Play the day"} className={classNames("grid size-11 shrink-0 place-items-center rounded-full bg-white text-navy-900 hover:bg-navy-50", BUTTON)}>
          <Icon name={playing ? "pause" : "play"} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="whitespace-nowrap text-xl font-medium tabular-nums tracking-[-0.02em]">{clock}</p>
            <p className="text-right text-sm leading-snug text-navy-100">{loading ? "Finding your neighbours…" : percent === 0 ? "Your plot in full sun" : `${percent}% of your plot in shade`}</p>
          </div>
          <input type="range" min={0} max={STEPS} value={Math.round(share * STEPS)} aria-label="Time of day" aria-valuetext={clock}
            onChange={(event) => { setPlaying(false); setShare(Number(event.target.value) / STEPS); }}
            className={classNames("mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-linear-to-r from-navy-400 via-sand-200 to-navy-400 accent-white", BUTTON,
              "[&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-sand-400 [&::-webkit-slider-thumb]:ring-4 [&::-webkit-slider-thumb]:ring-sand-400/30")} />
        </div>
      </div>
      <div role="group" aria-label="Day of the year" className="mt-1 flex gap-4 pl-15 text-sm">
        {SEASONS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={season === id} onClick={() => setSeason(id)}
            className={classNames("py-1 transition-colors", BUTTON, season === id ? "font-semibold text-white" : "text-navy-100 hover:text-white")}>{label}</button>
        ))}
      </div>
    </section>
  );
}
