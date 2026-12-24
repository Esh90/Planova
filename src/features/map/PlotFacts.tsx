"use client";

import { useMemo } from "react";
import type { Plot } from "@/core/contracts";
import { classNames, Icon, type IconName } from "@/ui";
import { formatFeet } from "@/ui/units";
import { ARRIVE, BOX } from "./glass";
import type { LandStatus } from "./landCheck";
import { areaLabel, bedroomsThatFit, shadeWords } from "./plotNumbers";
import { windName } from "./roads";

interface PlotFactsProps { plot: Plot; road: string | null; area?: string | null; land: LandStatus; landKind: string | null; checking: boolean; day: number[]; className?: string }

const HALF_TURN = 180;
const LAND: Record<LandStatus, { icon: IconName; text: string; tone: string }> = {
  free: { icon: "check", text: "Open land: no building or road on it", tone: "text-fixed" },
  building: { icon: "alert", text: "A building already stands here", tone: "text-problem" },
  road: { icon: "alert", text: "This is on a road", tone: "text-problem" },
  public: { icon: "alert", text: "This is public land, not for houses", tone: "text-problem" },
  unknown: { icon: "info", text: "No buildings are mapped here, so check the land yourself", tone: "text-navy-500" },
  unchecked: { icon: "alert", text: "The map data didn't load, so roads and buildings couldn't be checked. Make sure this is empty land for houses.", tone: "text-problem" },
};

function Fact({ icon, title, children, tone }: { icon: IconName; title: string; children: React.ReactNode; tone?: string }) {
  return (
    <li className="flex gap-3">
      <span className={classNames("mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-white/70", tone)}><Icon name={icon} className="size-4.5" /></span>
      <span className="min-w-0"><span className="block text-[12.5px] text-navy-400">{title}</span><span className="block text-[14.5px] leading-snug">{children}</span></span>
    </li>
  );
}

/** What a family wants to know about a plot before they choose it: is it free, how big, which way, what fits, how sunny. */
export function PlotFacts({ plot, road, area, land, landKind, checking, day, className }: PlotFactsProps) {
  const fits = useMemo(() => bedroomsThatFit({ ...plot, bearingDeg: 0 }), [plot.width, plot.depth]); // eslint-disable-line react-hooks/exhaustive-deps
  const status = checking ? { icon: "info" as IconName, text: "Checking the land…", tone: "text-navy-400" }
    : land === "public" && landKind ? { ...LAND.public, text: `This is a ${landKind}, which is not for houses` } : LAND[land];
  return (
    <section aria-label="About this plot" className={classNames(BOX, ARRIVE, "p-4", className)}>
      <h2 className="text-[15px] font-medium">About this plot</h2>
      <ul className="mt-3 space-y-3">
        <Fact icon={status.icon} title="Land" tone={status.tone}>{status.text}</Fact>
        {area && <Fact icon="pin" title="Where">{area}, Islamabad</Fact>}
        <Fact icon="home" title="Size">{formatFeet(plot.width)} × {formatFeet(plot.depth)} · {areaLabel(plot)}</Fact>
        <Fact icon="arrowUp" title="Faces">{windName(plot.bearingDeg + HALF_TURN).replace(/^\w/, (c) => c.toUpperCase())}{road ? `, onto ${road}` : ""}</Fact>
        <Fact icon="building" title="What fits">
          {fits.oneFloor > 0 ? `${fits.oneFloor} bedroom${fits.oneFloor > 1 ? "s" : ""} on one floor` : "Too small for a bedroom on one floor"}
          {fits.twoFloors > fits.oneFloor ? `, ${fits.twoFloors} on two floors` : ""}
        </Fact>
        {day.length > 0 && <Fact icon="eye" title="Sun today">{shadeWords(day)}</Fact>}
      </ul>
    </section>
  );
}
