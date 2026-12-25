"use client";

import { useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { Button, classNames, Icon } from "@/ui";
import { ARRIVE, FOCUS, GLASS } from "./glass";
import type { LandStatus } from "./landCheck";
import type { LayoutPlot } from "./layoutImport";
import { NeighbourBox } from "./NeighbourBox";
import { PlotChoice } from "./PlotChoice";
import { PlotFacts } from "./PlotFacts";
import type { PlotSpot } from "./plotFinder";
import type { PlotSize } from "./plotSizes";
import { SizeBox } from "./SizeBox";
import type { useSun } from "./useSun";

interface PlotBoxesProps {
  /** The chosen plot, or null while the family is still choosing. */
  plot: Plot | null;
  size: PlotSize;
  spots: PlotSpot[];
  finding: boolean;
  couldNotLoad: boolean;
  official: boolean;
  builtOfficial: number;
  onImport: (plots: LayoutPlot[]) => void;
  onClearLayout: () => void;
  sun: ReturnType<typeof useSun>;
  road: string | null;
  neighbour: Neighbour | null;
  neighbourMessage: string | null;
  loading: boolean;
  onSize: (size: PlotSize) => void;
  onFloors: (id: string, floors: number) => void;
  onRemove: (id: string) => void;
  onConfirm: () => void;
  onRetry: () => void;
  land: LandStatus;
  landKind: string | null;
  checking: boolean;
  /** In Islamabad: how many plots of this size the whole city has, or null when the size isn't a standard one. */
  city: { total: number | null; place?: string } | null;
  /** The sector or society of the chosen plot. */
  area: string | null;
}

const TABS = [{ id: "facts", label: "About" }, { id: "next", label: "Next door" }] as const;

/** Choosing the plot, then everything about it. A phone shows one box at a time, so the map stays in view. */
export function PlotBoxes(props: PlotBoxesProps) {
  const { plot, size, spots, finding, couldNotLoad, official, builtOfficial, onImport, onClearLayout, sun, road, neighbour, neighbourMessage, loading,
    onSize, onFloors, onRemove, onConfirm, onRetry, land, landKind, checking, city, area } = props;
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("facts");
  const only = (id: typeof tab) => (id === tab ? undefined : "max-lg:hidden");
  const blocked = land === "building" || land === "road" || land === "public";
  return (
    <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex flex-col gap-2 lg:inset-y-3 lg:left-3 lg:right-auto lg:w-76 lg:gap-2.25">
      <div className="flex min-h-0 flex-col gap-2 [scrollbar-width:none] lg:flex-1 lg:gap-2.25 lg:overflow-y-auto lg:rounded-[1.125rem]">
        {/* An official plot has its own size; elsewhere the family picks the size of plot to look for. */}
        {!official && <SizeBox plot={size} onChange={onSize} />}
        <PlotChoice size={size} spots={spots} finding={finding} couldNotLoad={couldNotLoad} official={official} builtOfficial={builtOfficial}
          chosen={plot !== null} city={city} onImport={onImport} onClearLayout={onClearLayout} onRetry={onRetry} className="shrink-0" />
        {plot && (
          <>
            <div role="group" aria-label="What to look at" className={classNames("flex rounded-[0.8125rem] p-1 lg:hidden", GLASS, ARRIVE)}>
              {TABS.map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={id === tab} onClick={() => setTab(id)}
                  className={classNames("min-h-9 flex-1 rounded-[0.625rem] text-sm font-medium", FOCUS, id === tab && "bg-navy-800 text-white")}>{label}</button>
              ))}
            </div>
            <PlotFacts plot={plot} road={road} area={area} land={land} landKind={landKind} checking={checking} day={sun.day} className={classNames("shrink-0", only("facts"))} />
            <NeighbourBox neighbour={neighbour} message={neighbourMessage} onFloors={(floors) => neighbour && onFloors(neighbour.id, floors)} onRemove={() => neighbour && onRemove(neighbour.id)}
              className={classNames("shrink-0", only("next"))} />
          </>
        )}
      </div>
      <Button variant="primary" disabled={!plot || loading || blocked || checking} onClick={onConfirm} className={classNames("min-h-13.5 shrink-0 text-[17px] shadow-[0_10px_26px] shadow-navy-900/20 disabled:opacity-75", ARRIVE, "delay-[400ms]")}>
        {!plot ? "Choose a plot on the map" : blocked ? "This plot can’t be used" : "Use this plot"}{plot && !blocked && <Icon name="arrowRight" />}
      </Button>
    </div>
  );
}
