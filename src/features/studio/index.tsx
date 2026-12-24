"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { House } from "@/core/contracts";
import { layoutOptions } from "@/core/layout/layoutOptions";
import { shortfalls } from "@/features/plan2d/planWishes";
import { generateHouse } from "@/core/layout/generateHouse";
import { ChatPanel, completeBrief, FamilyStep, settledFacts, useAssistant } from "@/features/chat";
import { PlanStep } from "@/features/plan2d";
import { useProject } from "@/store/project";
import { classNames } from "@/ui";
import { HouseStep } from "./HouseStep";
import type { StepId } from "./steps";
import { StudioHeader } from "./StudioHeader";

const MapStep = dynamic(() => import("@/features/map").then((module) => module.MapStep), { ssr: false, loading: () => <div className="fixed inset-0 bg-navy-900" /> });

const LAYOUTS_PER_PAGE = 3;
const PLAN_CHANGE_IDEAS = ["Turn the store into a gym", "Make the lounge bigger", "Add a dirty kitchen behind the kitchen"];
const PLAN_GREETING = "Tell me what to change in this plan, and I will redraw it here as you watch.";

export function Studio({ startWithSample = false, find }: { startWithSample?: boolean; find?: string }) {
  const { plot, brief, house, history, loadSample, setPlot, setHouse, updateBrief, undo } = useProject();
  // The answers the house was last drawn from. Drawing again from the same answers keeps changes made in the chat.
  const drawnFor = useRef<string | null>(null);
  const assistant = useAssistant();
  const [assumptions, setAssumptions] = useState<string[]>([]);
  const [step, setStep] = useState<StepId>(startWithSample ? "house" : "plot");
  // Other layouts for the same plot and family, shown on the plan step; each page is the next best three.
  const [layoutPage, setLayoutPage] = useState(0);
  const [chosenLayout, setChosenLayout] = useState<string | null>(null);
  // Every layout for the plot, best first, shown three at a time.
  const allOptions = useMemo(() => (step === "plan" && plot ? layoutOptions(plot, brief, { count: LAYOUTS_PER_PAGE * 10 }) : []), [step, plot, brief]);
  const pages = Math.max(1, Math.ceil(allOptions.length / LAYOUTS_PER_PAGE));
  const options = allOptions.slice((layoutPage % pages) * LAYOUTS_PER_PAGE, (layoutPage % pages + 1) * LAYOUTS_PER_PAGE);
  const sameRooms = (a: House, b: House) => JSON.stringify(a.rooms) === JSON.stringify(b.rooms);
  const shownLayout = chosenLayout ?? (house ? options.find((option) => sameRooms(option.house, house))?.id ?? null : null);

  useEffect(() => { if (startWithSample) loadSample(); }, [startWithSample, loadSample]);
  // The street's satellite pictures start downloading while the family looks at the floor plan, so the 3D view opens on them.
  useEffect(() => {
    if (!plot || step === "plot") return;
    void import("@/features/world/satellite/useSatellite").then(({ prefetchSatellite }) => prefetchSatellite(plot));
  }, [plot, step]);

  function draw() {
    if (!plot) return;
    const full = completeBrief(brief);
    const key = JSON.stringify([plot, full]);
    if (house && drawnFor.current === key) { setStep("plan"); return; }
    drawnFor.current = key;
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
              hasMore: (layoutPage % pages) + 1 < pages,
              onMore: () => { setLayoutPage((page) => ((page % pages) + 1 < pages ? page + 1 : 0)); setChosenLayout(null); },
            }}
            settings={plot ? {
              brief: completeBrief(brief), shortfalls: shortfalls(completeBrief(brief), house),
              onChange: (next) => { updateBrief(next); drawnFor.current = JSON.stringify([plot, completeBrief(next)]); setHouse(generateHouse(plot, next)); setLayoutPage(0); setChosenLayout(null); },
            } : undefined}
            onAskForChanges={() => setStep("family")}
            changeChat={{
              chat: <ChatPanel assistant={assistant} suggestions={PLAN_CHANGE_IDEAS} placeholder="Describe a change" greeting={PLAN_GREETING} />,
              canUndo: history.length > 0, onUndo: undo,
            }} />
        )}
        {step === "house" && house && <HouseStep house={house} assistant={assistant} />}
      </main>
    </div>
  );
}
