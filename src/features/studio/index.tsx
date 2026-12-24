"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { generateHouse } from "@/core/layout/generateHouse";
import { completeBrief, FamilyStep, settledFacts, useAssistant } from "@/features/chat";
import { PlanStep } from "@/features/plan2d";
import { useProject } from "@/store/project";
import type { StepId } from "./steps";
import { StudioHeader } from "./StudioHeader";

const World = dynamic(() => import("@/features/world").then((module) => module.World), { ssr: false });
const MapStep = dynamic(() => import("@/features/map").then((module) => module.MapStep), { ssr: false });

export function Studio({ startWithSample = false }: { startWithSample?: boolean }) {
  const { plot, brief, house, neighbours, mode, activeTest, loadSample, setPlot, setHouse, updateBrief } = useProject();
  const assistant = useAssistant();
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [step, setStep] = useState<StepId>(startWithSample ? "house" : "plot");

  useEffect(() => { if (startWithSample) loadSample(); }, [startWithSample, loadSample]);

  function draw() {
    if (!plot) return;
    const full = completeBrief(brief);
    setAssumptions(settledFacts(brief).filter(({ assumed }) => assumed).map(({ label, value }) => `${label}: ${value}`));
    updateBrief(full);
    setHouse(generateHouse(plot, full));
    setStep("plan");
  }

  const isAvailable = (id: StepId) => id === "plot" || (id === "family" ? plot !== null : house !== null);

  return (
    <div className="flex h-dvh flex-col">
      <StudioHeader step={step} isAvailable={isAvailable} onStep={setStep} />
      <main className="min-h-0 flex-1">
        {step === "plot" && <MapStep initialPlot={plot} onConfirm={(next, around) => { setPlot(next, around); setStep("family"); }} />}
        {step === "family" && <FamilyStep assistant={assistant} onDraw={draw} />}
        {step === "plan" && house && (
          <PlanStep house={house} assumptions={assumptions} onApprove={() => setStep("house")} onBack={() => setStep("family")} />
        )}
        {step === "house" && house && <World house={house} neighbours={neighbours} mode={mode} activeTest={activeTest} />}
      </main>
    </div>
  );
}
