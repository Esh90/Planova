"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { classNames } from "@/ui";
import { ARRIVE, BOX, CHOICE, CHOICE_OFF } from "./glass";
import { SEASONS } from "./sun";
import type { useSun } from "./useSun";

interface SunBoxProps { sun: ReturnType<typeof useSun>; loading: boolean; className?: string }

const STEPS = 200;
/** When the houses next door are found, the morning passes once to show what the slider does. */
const MORNING_MS = 2600, FROM = 0.2, TO = 0.5;
const SMALLEST_BAR = 3;

export function SunBox({ sun, loading, className }: SunBoxProps) {
  const { season, setSeason, share, setShare, clock, sunny, day } = sun;
  const shown = useRef(false);
  const pass = useEffectEvent((done: number) => setShare(FROM + (TO - FROM) * (1 - (1 - done) ** 3)));

  useEffect(() => {
    if (loading || shown.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start = 0, frame = 0;
    const tick = (now: number) => {
      start ||= now;
      const done = Math.min(1, (now - start) / MORNING_MS);
      pass(done);
      if (done < 1 && !shown.current) frame = requestAnimationFrame(tick);
      else shown.current = true;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loading]);

  const position = `${share * 100}%`;
  return (
    <section aria-label="Sun on your plot" className={classNames(BOX, ARRIVE, "flex flex-col p-4 pt-3.5 delay-100", className)}>
      <h2 className="text-[15px] font-medium">Sun on your plot</h2>
      <p className="mt-0.5 flex items-baseline justify-between gap-3">
        <span className="whitespace-nowrap text-[1.5625rem] font-medium leading-tight tracking-[-0.02em] tabular-nums">{clock}</span>
        <span className="text-right text-sm text-navy-400">{loading ? "Finding your neighbours…" : `${Math.round(sunny * 100)}% in sun`}</span>
      </p>
      <div aria-hidden="true" className="mt-3 flex h-12 items-end gap-0.75 lg:h-auto lg:min-h-16 lg:flex-1">
        {day.map((sunlit, part) => (
          <span key={part} style={{ height: `${Math.max(SMALLEST_BAR, loading ? 0 : sunlit * 100)}%`, transitionDelay: `${part * 25}ms` }}
            className={classNames("flex-1 rounded-t-[3px] transition-[height] duration-700 ease-out", (part + 0.5) / day.length <= share ? "bg-navy-500" : "bg-white/90")} />
        ))}
      </div>
      <div className="relative h-7.5 shrink-0 rounded-[0.625rem] border border-white/70 bg-white/25 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-navy-900">
        <div aria-hidden="true" style={{ width: position }} className="absolute inset-y-0 left-0 rounded-[0.5625rem] bg-navy-800" />
        <div aria-hidden="true" style={{ left: `clamp(0px, calc(${position} - 0.9375rem), calc(100% - 1.875rem))` }}
          className="absolute -inset-y-px grid w-7.5 place-items-center rounded-[0.5625rem] bg-white shadow-md"><span className="h-2.5 w-1.75 border-x border-navy-400" /></div>
        <input type="range" min={0} max={STEPS} value={Math.round(share * STEPS)} aria-label="Time of day" aria-valuetext={clock}
          onChange={(event) => { shown.current = true; setShare(Number(event.target.value) / STEPS); }} className="absolute inset-0 size-full cursor-pointer opacity-0" />
      </div>
      <p aria-hidden="true" className="mt-1.5 flex justify-between text-[12.5px] text-navy-400 max-lg:hidden"><span>Sunrise</span><span>Sunset</span></p>
      <div role="group" aria-label="Day of the year" className="mt-2.5 grid grid-cols-3 gap-1.25">
        {SEASONS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={season === id} onClick={() => setSeason(id)} className={classNames(CHOICE, season === id ? "border-white bg-white" : CHOICE_OFF)}>{label}</button>
        ))}
      </div>
    </section>
  );
}
