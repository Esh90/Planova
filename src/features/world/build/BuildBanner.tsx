"use client";

import type { BuildStage } from "./buildStages";

/** What is being built right now, shown across the top while the time-lapse plays. */
export function BuildBanner({ stage, step, steps }: { stage: BuildStage; step: number; steps: number }) {
  return (
    <div role="status" aria-live="polite"
      className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-xl bg-navy-900/85 px-4 py-2 text-center text-sand-50 shadow-lg backdrop-blur">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-sand-200">Step {step} of {steps}</p>
      <p className="text-sm font-semibold">{stage.label}</p>
    </div>
  );
}
