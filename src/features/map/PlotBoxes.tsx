"use client";

import { useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { Button, classNames, Icon } from "@/ui";
import { ARRIVE, FOCUS, GLASS } from "./glass";
import { NeighbourBox } from "./NeighbourBox";
import { SizeBox } from "./SizeBox";
import { SunBox } from "./SunBox";
import { TurnBox } from "./TurnBox";
import type { useSun } from "./useSun";

interface PlotBoxesProps {
  plot: Plot;
  sun: ReturnType<typeof useSun>;
  road: string | null;
  neighbour: Neighbour | null;
  neighbourMessage: string | null;
  loading: boolean;
  onChange: (change: Partial<Plot>) => void;
  onFloors: (id: string, floors: number) => void;
  onRemove: (id: string) => void;
  onConfirm: () => void;
}

const TABS = [{ id: "sun", label: "Sun" }, { id: "turn", label: "Direction" }, { id: "next", label: "Next door" }] as const;

/** Everything about the plot. A phone shows one box at a time, so the map stays in view. */
export function PlotBoxes({ plot, sun, road, neighbour, neighbourMessage, loading, onChange, onFloors, onRemove, onConfirm }: PlotBoxesProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("sun");
  const only = (id: typeof tab) => (id === tab ? undefined : "max-lg:hidden");
  return (
    <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex flex-col gap-2 lg:inset-y-3 lg:left-3 lg:right-auto lg:w-76 lg:gap-2.25">
      <div className="flex min-h-0 flex-col gap-2 [scrollbar-width:none] lg:flex-1 lg:gap-2.25 lg:overflow-y-auto lg:rounded-[1.125rem]">
        <SizeBox plot={plot} onChange={onChange} />
        <div role="group" aria-label="What to look at" className={classNames("flex rounded-[0.8125rem] p-1 lg:hidden", GLASS, ARRIVE)}>
          {TABS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === tab} onClick={() => setTab(id)}
              className={classNames("min-h-9 flex-1 rounded-[0.625rem] text-sm font-medium", FOCUS, id === tab && "bg-navy-800 text-white")}>{label}</button>
          ))}
        </div>
        <SunBox sun={sun} loading={loading} className={classNames("lg:min-h-64 lg:flex-1", only("sun"))} />
        <TurnBox plot={plot} road={road} onTurn={(bearingDeg) => onChange({ bearingDeg })} className={classNames("shrink-0", only("turn"))} />
        <NeighbourBox neighbour={neighbour} message={neighbourMessage} onFloors={(floors) => neighbour && onFloors(neighbour.id, floors)} onRemove={() => neighbour && onRemove(neighbour.id)}
          className={classNames("shrink-0", only("next"))} />
      </div>
      <Button variant="primary" disabled={loading} onClick={onConfirm} className={classNames("min-h-13.5 shrink-0 text-[17px] shadow-[0_10px_26px] shadow-navy-900/20 disabled:opacity-75", ARRIVE, "delay-[400ms]")}>Use this plot<Icon name="arrowRight" /></Button>
    </div>
  );
}
