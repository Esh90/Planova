"use client";

import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";
import type { House, WorldMode } from "@/core/contracts";
import { type Assistant, ChatPanel } from "@/features/chat";
import { FloorPlan } from "@/features/plan2d";
import { TestsPanel } from "@/features/tests-ui";
import { useProject } from "@/store/project";
import { Button, classNames, Icon, Notice, Segmented } from "@/ui";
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
  const showPlan = wantsPlan || !canShow3d;
  const pickView = (id: WorldMode | "plan") => {
    setWantsPlan(id === "plan");
    if (id !== "plan") setMode(id);
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-1">
      <div className="flex min-h-0 min-w-0 flex-col bg-white">
        <div className="overflow-x-auto [scrollbar-width:none] border-b border-navy-50 px-3 py-2 lg:px-7 lg:py-3">
          <Segmented label="View" value={showPlan ? "plan" : mode} onChange={pickView} className="w-fit"
            options={VIEWS.map((view) => ({ ...view, disabled: view.id !== "plan" && !canShow3d }))} />
        </div>
        {!canShow3d && <Notice className="m-3">This device can&apos;t show 3D, so here is your floor plan. Every test still works.</Notice>}
        <div className="min-h-0 flex-1">
          {showPlan ? <FloorPlan house={house} test={activeTest} /> : <World house={house} neighbours={neighbours} mode={mode} activeTest={activeTest} />}
        </div>
      </div>
      <aside className="flex min-h-0 flex-col border-t border-navy-100 bg-white lg:border-l lg:border-t-0">
        <div className="flex items-center gap-5 border-b border-navy-50 px-5 lg:px-7" role="group" aria-label="Panel">
          {TABS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
              className={classNames("min-h-12 border-b-2 text-sm font-semibold transition-colors lg:min-h-[3.8rem]", tab === id ? "border-navy-900 text-navy-900" : "border-transparent text-navy-400 hover:text-navy-900")}>{label}</button>
          ))}
          <Button size="small" variant="quiet" className="-mr-3 ml-auto" disabled={!history.length} onClick={undo}><Icon name="undo" className="size-4" />Undo</Button>
        </div>
        {tab === "tests"
          ? <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 lg:px-7"><TestsPanel /></div>
          : <div className="min-h-0 flex-1"><ChatPanel assistant={assistant} suggestions={CHANGE_IDEAS} placeholder="Describe a change" greeting={GREETING} /></div>}
        <p className="border-t border-navy-50 px-5 py-2.5 text-xs lg:px-7 text-navy-400">Concept plan. Not for construction. Have a licensed engineer or architect check it.</p>
      </aside>
    </div>
  );
}
