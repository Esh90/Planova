"use client";

import { useState } from "react";
import type { Plot } from "@/core/contracts";
import { Button, Chip } from "@/ui";
import { formatMetres, feetToMetres, metresToFeet } from "@/ui/units";
import { normaliseBearing } from "./geo";
import { clampFeet, CUSTOM_SIZE_FEET, PLOT_PRESETS, type PlotSize } from "./plotSizes";

interface PlotControlsProps { plot: Plot; onChange: (change: Partial<Plot>) => void }

const QUARTER_TURN = 90;
const isSize = (plot: Plot, size: PlotSize) => plot.width === size.width && plot.depth === size.depth;

function FeetInput({ label, metres, onCommit }: { label: string; metres: number; onCommit: (metres: number) => void }) {
  const [text, setText] = useState(String(Math.round(metresToFeet(metres))));
  const commit = () => {
    const feet = clampFeet(Number(text) || CUSTOM_SIZE_FEET.min);
    setText(String(feet));
    onCommit(feetToMetres(feet));
  };
  return (
    <label className="flex-1 text-sm">
      {label}
      <input type="number" inputMode="numeric" value={text} min={CUSTOM_SIZE_FEET.min} max={CUSTOM_SIZE_FEET.max}
        onChange={(event) => setText(event.target.value)} onBlur={commit}
        onKeyDown={(event) => { if (event.key === "Enter") commit(); }}
        className="mt-1 w-full rounded-lg border border-navy-100 bg-white px-3 py-2" />
    </label>
  );
}

export function PlotControls({ plot, onChange }: PlotControlsProps) {
  const [custom, setCustom] = useState(!PLOT_PRESETS.some((preset) => isSize(plot, preset)));
  const turn = (degrees: number) => onChange({ bearingDeg: normaliseBearing(plot.bearingDeg + degrees) });
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="font-semibold">Plot size</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLOT_PRESETS.map(({ id, label, width, depth }) => (
            <Chip key={id} selected={!custom && isSize(plot, { width, depth })}
              onClick={() => { setCustom(false); onChange({ width, depth }); }}>{label}</Chip>
          ))}
          <Chip selected={custom} onClick={() => setCustom(true)}>Custom</Chip>
        </div>
        {custom && (
          <div className="mt-3 flex gap-3">
            <FeetInput label="Width along the road (ft)" metres={plot.width} onCommit={(width) => onChange({ width })} />
            <FeetInput label="Depth (ft)" metres={plot.depth} onCommit={(depth) => onChange({ depth })} />
          </div>
        )}
        <p className="mt-2 text-sm text-navy-400">{formatMetres(plot.width)} wide, {formatMetres(plot.depth)} deep</p>
      </fieldset>
      <fieldset>
        <legend className="font-semibold">Turn the plot to face the road</legend>
        <p className="mt-1 text-sm text-navy-400">The thick sand-coloured line should lie along your road.</p>
        <label className="mt-3 block text-sm">
          Direction: {plot.bearingDeg}°
          <input type="range" min={0} max={359} value={plot.bearingDeg} className="mt-1 w-full accent-navy-500"
            onChange={(event) => onChange({ bearingDeg: Number(event.target.value) })} />
        </label>
        <div className="mt-2 flex gap-2">
          <Button size="small" onClick={() => turn(-QUARTER_TURN)}>Turn left</Button>
          <Button size="small" onClick={() => turn(QUARTER_TURN)}>Turn right</Button>
        </div>
      </fieldset>
    </div>
  );
}
