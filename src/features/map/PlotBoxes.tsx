"use client";

import { useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { Button, classNames, Icon } from "@/ui";
import { ARRIVE, FOCUS, GLASS } from "./glass";
import { NeighbourBox } from "./NeighbourBox";
import { SizeBox } from "./SizeBox";
import type { LandStatus } from "./landCheck";
import { PlotFacts } from "./PlotFacts";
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
  land: LandStatus;
  /** What the public land is, when the plot stands on some. */
  landKind: string | null;
  checking: boolean;
  /** Moves the plot to the nearest open land, when it stands on a building or road. */
  onMoveToFree: (() => void) | null;
}

const TABS = [{ id: "facts", label: "About" }, { id: "turn", label: "Direction" }, { id: "next", label: "Next door" }] as const;

/** Everything about the plot. A phone shows one box at a time, so the map stays in view. */
export function PlotBoxes({ plot, sun, road, neighbour, neighbourMessage, loading, onChange, onFloors, onRemove, onConfirm, land, landKind, checking, onMoveToFree }: PlotBoxesProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("facts");
  const blocked = land === "building" || land === "road" || land === "public";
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
        <PlotFacts plot={plot} road={road} land={land} landKind={landKind} checking={checking} day={sun.day} className={classNames("shrink-0", only("facts"))} />
        <TurnBox plot={plot} road={road} onTurn={(bearingDeg) => onChange({ bearingDeg })} className={classNames("shrink-0", only("turn"))} />
        <NeighbourBox neighbour={neighbour} message={neighbourMessage} onFloors={(floors) => neighbour && onFloors(neighbour.id, floors)} onRemove={() => neighbour && onRemove(neighbour.id)}
          className={classNames("shrink-0", only("next"))} />
      </div>
      {blocked && onMoveToFree && (
        <Button variant="outline" onClick={onMoveToFree} className={classNames("min-h-11 shrink-0", ARRIVE)}><Icon name="pin" />Move to the nearest open land</Button>
      )}
      <Button variant="primary" disabled={loading || blocked || checking} onClick={onConfirm} className={classNames("min-h-13.5 shrink-0 text-[17px] shadow-[0_10px_26px] shadow-navy-900/20 disabled:opacity-75", ARRIVE, "delay-[400ms]")}>{blocked ? "Choose open land first" : "Use this plot"}{!blocked && <Icon name="arrowRight" />}</Button>
    </div>
  );
}
