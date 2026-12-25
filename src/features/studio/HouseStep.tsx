"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import type { House, WorldMode } from "@/core/contracts";
import { type Assistant, ChatPanel } from "@/features/chat";
import { FloorPlan } from "@/features/plan2d";
import { TestsPanel } from "@/features/tests-ui";
import { useProject } from "@/store/project";
import { Button, classNames, Icon, Notice, Segmented, Stage } from "@/ui";
import { hasWebGl } from "./webGl";

const World = dynamic(() => import("@/features/world").then((module) => module.World), {
  ssr: false, loading: () => <p className="grid h-full place-items-center text-navy-400">Building your house…</p>,
});

const VIEWS: { id: WorldMode | "plan"; label: string }[] = [
  { id: "orbit", label: "Outside view" }, { id: "walk", label: "Walk inside" }, { id: "avatar", label: "Follow a person" }, { id: "plan", label: "Floor plan" },
];
const TABS = [{ id: "tests", label: "Family tests" }, { id: "chat", label: "Ask for a change" }] as const;
const CHANGE_IDEAS = ["Add a bedroom upstairs for me", "Open the washroom from the hall", "Why did the guest test fail?"];
const GREETING = "Here is your house. Tell me what to change, or ask about a test result.";
const neverChanges = () => () => undefined;

/** Step 4: see the house, test it and change it. */
export function HouseStep({ house, assistant }: { house: House; assistant: Assistant }) {
  const { neighbours, mode, activeTest, history, setMode, undo } = useProject();
  const canShow3d = useSyncExternalStore(neverChanges, hasWebGl, () => true);
  const [wantsPlan, setWantsPlan] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("tests");
  // The panel folds away so the house can fill the whole stage.
  const [panelOpen, setPanelOpen] = useState(true);
  const showPlan = wantsPlan || !canShow3d;
  const pickView = (id: WorldMode | "plan") => {
    setWantsPlan(id === "plan");
    if (id !== "plan") setMode(id);
  };

  const panel = (
    <aside className="flex h-full min-h-0 flex-col">
        <div className="flex items-center gap-5 border-b border-navy-50 px-5 lg:px-7" role="group" aria-label="Panel">
          {TABS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
              className={classNames("min-h-12 border-b-2 text-sm font-semibold transition-colors lg:min-h-[3.8rem]", tab === id ? "border-navy-900 text-navy-900" : "border-transparent text-navy-400 hover:text-navy-900")}>{label}</button>
          ))}
          <Button size="small" variant="quiet" className="ml-auto" disabled={!history.length} onClick={undo}><Icon name="undo" className="size-4" />Undo</Button>
          <button type="button" aria-label="Hide the panel" title="Hide the panel" onClick={() => setPanelOpen(false)}
            className="-mr-2 grid size-9 place-items-center rounded-full text-navy-500 transition-colors hover:bg-navy-50 focus-visible:outline-2 focus-visible:outline-navy-500"><Icon name="arrowRight" className="size-4.5" /></button>
        </div>
        {tab === "tests"
          ? <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 lg:px-7"><TestsPanel /></div>
          : <div className="min-h-0 flex-1"><ChatPanel assistant={assistant} suggestions={CHANGE_IDEAS} placeholder="Describe a change" greeting={GREETING} /></div>}
        <p className="border-t border-navy-50 px-5 py-2.5 text-xs lg:px-7 text-navy-400">Concept plan. Not for construction. Have a licensed engineer or architect check it.</p>
    </aside>
  );

  return (
    <Stage panel={panelOpen ? panel : undefined} tall={showPlan}>
      <div className="absolute inset-0 overflow-hidden">
        {showPlan
          ? <div className="h-full px-2 pb-[4.25rem] pt-2 lg:px-3 lg:pb-[5.75rem] lg:pt-3"><FloorPlan house={house} test={activeTest} /></div>
          : <World house={house} neighbours={neighbours} mode={mode} activeTest={activeTest} />}
      </div>
      {!panelOpen && (
        <Button size="small" variant="outline" onClick={() => setPanelOpen(true)} className="absolute right-3 top-3 z-20 shadow-2xl lg:right-6 lg:top-6">
          <Icon name="arrowLeft" className="size-4" />Tests and changes
        </Button>
      )}
      {!canShow3d && <Notice className="absolute inset-x-3 top-3 lg:inset-x-8 lg:top-6">This device can&apos;t show 3D, so here is your floor plan. Every test still works.</Notice>}
      <div className="absolute inset-x-0 bottom-3 flex overflow-x-auto px-3 [scrollbar-width:none] lg:bottom-6">
        <Segmented label="View" value={showPlan ? "plan" : mode} onChange={pickView} className="mx-auto w-fit shadow-2xl"
          options={VIEWS.map((view) => ({ ...view, disabled: view.id !== "plan" && !canShow3d }))} />
      </div>
    </Stage>
  );
}
