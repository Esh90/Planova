"use client";

import { classNames } from "@/ui";
import { CARD } from "../ui/look";
import type { BuildStage } from "./buildStages";

/** What is being built right now, shown across the top while the time-lapse plays. */
export function BuildBanner({ stage, step, steps }: { stage: BuildStage; step: number; steps: number }) {
  return (
    <div role="status" aria-live="polite" className={classNames(CARD, "pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 px-5 py-2.5 text-center lg:top-6")}>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-sand-700">Step {step} of {steps}</p>
      <p className="text-sm font-semibold">{stage.label}</p>
    </div>
  );
}
