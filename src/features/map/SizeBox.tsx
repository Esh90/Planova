"use client";

import { useState } from "react";
import type { Plot } from "@/core/contracts";
import { classNames, FIELD } from "@/ui";
import { feetToMetres, metresToFeet } from "@/ui/units";
import { ARRIVE, BOX, FOCUS } from "./glass";
import { clampFeet, CUSTOM_SIZE_FEET, PLOT_PRESETS, type PlotSize } from "./plotSizes";

interface SizeBoxProps { plot: Pick<Plot, "width" | "depth">; onChange: (size: PlotSize) => void }

/** The picture of each size is drawn to this scale, in pixels for each metre. */
const SCALE = 1.25;
const TILE = "flex h-16 flex-col items-center justify-end gap-1.5 pb-2 text-[12.5px] font-medium lg:h-21 lg:gap-2 lg:pb-2.75";

function FeetInput({ label, metres, onCommit }: { label: string; metres: number; onCommit: (metres: number) => void }) {
  const [text, setText] = useState(String(Math.round(metresToFeet(metres))));
  const commit = () => {
    const feet = clampFeet(Number(text) || CUSTOM_SIZE_FEET.min);
    setText(String(feet));
    onCommit(feetToMetres(feet));
  };
  return (
    <label className="min-w-0 flex-1 text-[13px]">
      {label}
      <input type="number" inputMode="numeric" value={text} min={CUSTOM_SIZE_FEET.min} max={CUSTOM_SIZE_FEET.max}
        onChange={(event) => setText(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === "Enter") commit(); }}
        className={`${FIELD} mt-1 w-full`} />
    </label>
  );
}

export function SizeBox({ plot, onChange }: SizeBoxProps) {
  const preset = PLOT_PRESETS.find(({ width, depth }) => width === plot.width && depth === plot.depth);
  const [custom, setCustom] = useState(!preset);
  const tile = (selected: boolean) => classNames(BOX, FOCUS, TILE, "transition-colors", selected ? "border-transparent! bg-navy-800! text-white!" : "hover:bg-white/90");
  return (
    <div className={classNames("space-y-2", ARRIVE)}>
      <div role="group" aria-label="Plot size" className="grid grid-cols-4 gap-1.5">
        {PLOT_PRESETS.map(({ id, label, width, depth }) => {
          const selected = !custom && preset?.id === id;
          return (
            <button key={id} type="button" aria-pressed={selected} onClick={() => { setCustom(false); onChange({ width, depth }); }} className={tile(selected)}>
              <span aria-hidden="true" style={{ width: width * SCALE, height: depth * SCALE }} className={classNames("rounded-[2px] border-[1.5px] max-lg:scale-75 max-lg:-mb-1", selected ? "border-sand-500 bg-sand-500" : "border-navy-400")} />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          );
        })}
        <button type="button" aria-pressed={custom} onClick={() => setCustom(true)} className={tile(custom)}>
          <span aria-hidden="true" className={classNames("size-5 rounded-[2px] border-[1.5px] border-dashed", custom ? "border-sand-500" : "border-navy-400")} />
          Other
        </button>
      </div>
      {custom && (
        <div className={classNames(BOX, "flex gap-3 p-4 pt-3")}>
          <FeetInput label="Along the road (ft)" metres={plot.width} onCommit={(width) => onChange({ width, depth: plot.depth })} />
          <FeetInput label="Depth (ft)" metres={plot.depth} onCommit={(depth) => onChange({ width: plot.width, depth })} />
        </div>
      )}
    </div>
  );
}
