"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import type { House } from "@/core/contracts";
import { layoutOptions } from "@/core/layout/layoutOptions";
import { shortfalls } from "@/features/plan2d/planWishes";
import { generateHouse } from "@/core/layout/generateHouse";
import { completeBrief, FamilyStep, settledFacts, useAssistant } from "@/features/chat";
import { PlanStep } from "@/features/plan2d";
import { useProject } from "@/store/project";
import { classNames } from "@/ui";
import { HouseStep } from "./HouseStep";
import type { StepId } from "./steps";
import { StudioHeader } from "./StudioHeader";

const MapStep = dynamic(() => import("@/features/map").then((module) => module.MapStep), { ssr: false, loading: () => <div className="fixed inset-0 bg-navy-900" /> });

export function Studio({ startWithSample = false, find }: { startWithSample?: boolean; find?: string }) {
  const { plot, brief, house, loadSample, setPlot, setHouse, updateBrief } = useProject();
  const assistant = useAssistant();
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [step, setStep] = useState<StepId>(startWithSample ? "house" : "plot");
  // Other layouts for the same plot and family, shown on the plan step; each page is the next best three.
  const [layoutPage, setLayoutPage] = useState(0);
  const [chosenLayout, setChosenLayout] = useState<string | null>(null);
  const options = useMemo(() => (step === "plan" && plot ? layoutOptions(plot, brief, { page: layoutPage }) : []), [step, plot, brief, layoutPage]);
  const sameRooms = (a: House, b: House) => JSON.stringify(a.rooms) === JSON.stringify(b.rooms);
  const shownLayout = chosenLayout ?? (house ? options.find((option) => sameRooms(option.house, house))?.id ?? null : null);

  useEffect(() => { if (startWithSample) loadSample(); }, [startWithSample, loadSample]);

  function draw() {
    if (!plot) return;
    const full = completeBrief(brief);
    setAssumptions(settledFacts(brief).filter(({ assumed }) => assumed).map(({ label, value }) => `${label}: ${value}`));
    updateBrief(full);
    setHouse(generateHouse(plot, full));
    setLayoutPage(0);
    setChosenLayout(null);
    setStep("plan");
  }

  return (
    <div className="flex h-dvh flex-col bg-page">
      {/* The map takes the whole page. */}
      {step !== "plot" && <StudioHeader step={step} onStep={setStep} />}
      <main className={classNames("min-h-0 flex-1 px-2 pb-2 lg:px-3.5 lg:pb-3.5", step === "plot" && "pt-2 lg:pt-3.5")}>
        {step === "plot" && <MapStep initialPlot={plot} find={find} onConfirm={(next, around) => { setPlot(next, around); setStep("family"); }} />}
        {step === "family" && <FamilyStep assistant={assistant} onDraw={draw} />}
        {step === "plan" && house && (
          <PlanStep house={house} assumptions={assumptions} onApprove={() => setStep("house")} onBack={() => setStep("family")}
            layouts={{
              options, chosenId: shownLayout,
              onChoose: (option) => { setChosenLayout(option.id); setHouse(option.house); },
              onMore: () => { setLayoutPage((page) => page + 1); setChosenLayout(null); },
            }}
            settings={plot ? {
              brief: completeBrief(brief), shortfalls: shortfalls(completeBrief(brief), house),
              onChange: (next) => { updateBrief(next); setHouse(generateHouse(plot, next)); setLayoutPage(0); setChosenLayout(null); },
            } : undefined}
            onAskForChanges={() => setStep("family")} />
        )}
        {step === "house" && house && <HouseStep house={house} assistant={assistant} />}
      </main>
    </div>
  );
}
