"use client";

import { useState } from "react";
import type { Plot } from "@/core/contracts";
import { Button, FIELD, Icon, Segmented } from "@/ui";
import { formatMetres, feetToMetres, metresToFeet } from "@/ui/units";
import { normaliseBearing } from "./geo";
import { clampFeet, CUSTOM_SIZE_FEET, PLOT_PRESETS, type PlotSize } from "./plotSizes";

interface PlotControlsProps { plot: Plot; onChange: (change: Partial<Plot>) => void }

const QUARTER_TURN = 90;
const CUSTOM = "custom";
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
        className={`${FIELD} mt-1 w-full`} />
    </label>
  );
}

export function PlotControls({ plot, onChange }: PlotControlsProps) {
  const [custom, setCustom] = useState(!PLOT_PRESETS.some((preset) => isSize(plot, preset)));
  const turn = (degrees: number) => onChange({ bearingDeg: normaliseBearing(plot.bearingDeg + degrees) });
  const pickSize = (id: string) => {
    const preset = PLOT_PRESETS.find((option) => option.id === id);
    setCustom(!preset);
    if (preset) onChange({ width: preset.width, depth: preset.depth });
  };
  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="text-sm font-semibold text-navy-900">Plot size</legend>
        <Segmented label="Plot size" value={custom ? CUSTOM : PLOT_PRESETS.find((preset) => isSize(plot, preset))?.id ?? null} className="mt-2"
          options={[...PLOT_PRESETS.map(({ id, label }) => ({ id: String(id), label })), { id: CUSTOM, label: "Custom" }]} onChange={pickSize} />
        {custom && (
          <div className="mt-3 flex gap-3">
            <FeetInput label="Width along the road (ft)" metres={plot.width} onCommit={(width) => onChange({ width })} />
            <FeetInput label="Depth (ft)" metres={plot.depth} onCommit={(depth) => onChange({ depth })} />
          </div>
        )}
        <p className="mt-2 text-sm text-navy-400">{formatMetres(plot.width)} wide, {formatMetres(plot.depth)} deep</p>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold text-navy-900">Turn the plot to face the road</legend>
        <p className="mt-1 text-sm text-navy-400">The thick sand-coloured line should lie along your road.</p>
        <label className="mt-3 block text-sm">
          <span className="flex justify-between"><span>Direction</span><span className="font-medium text-navy-900">{plot.bearingDeg}°</span></span>
          <input type="range" min={0} max={359} value={plot.bearingDeg} className="mt-1 w-full accent-navy-500"
            onChange={(event) => onChange({ bearingDeg: Number(event.target.value) })} />
        </label>
        <div className="mt-2 flex gap-2">
          <Button size="small" onClick={() => turn(-QUARTER_TURN)}><Icon name="turnLeft" className="size-4" />Turn left</Button>
          <Button size="small" onClick={() => turn(QUARTER_TURN)}><Icon name="turnRight" className="size-4" />Turn right</Button>
        </div>
      </fieldset>
    </div>
  );
}
