"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { Brief, House, TestResult, WorldMode } from "@/core/contracts";
import { sampleBrief, sampleNeighbours, samplePlot } from "@/core/fixtures";
import { type LayoutOption, layoutOptions } from "@/core/layout/layoutOptions";
import { LayoutPicker } from "./layouts/LayoutPicker";
import { PlotForm, type PlotInput } from "./sandbox/PlotForm";
import { TEST_SCENES } from "./sandbox/testScenes";
import { Icon } from "./ui/Icon";

const World = dynamic(() => import("./index").then((module) => module.World), { ssr: false });

const MODES: { id: WorldMode; label: string }[] = [{ id: "orbit", label: "Overview" }, { id: "walk", label: "Walk" }, { id: "avatar", label: "Avatar" }];
const METRES_PER_FOOT = 0.3048;
/** The sample neighbours fit the sample plot only, give or take rounding from feet. */
const SAMPLE_FIT = 0.05;
const NO_NEIGHBOURS: typeof sampleNeighbours = [];
const START: PlotInput = { widthFt: 25, depthFt: 45, bedrooms: 2, floors: 0, wishes: "" };

/** Development page: describe a plot and family, choose from the layouts made for it, and explore it in 3D. */
export function WorldSandbox() {
  const [input, setInput] = useState<PlotInput>(START);
  const [page, setPage] = useState(0);
  const [chosen, setChosen] = useState<LayoutOption | null>(null);
  const [testScene, setTestScene] = useState<string | null>(null);
  const [mode, setMode] = useState<WorldMode>("orbit");
  const [drawerOpen, setDrawerOpen] = useState(true);

  const plot = useMemo(() => ({ ...samplePlot, width: +(input.widthFt * METRES_PER_FOOT).toFixed(2), depth: +(input.depthFt * METRES_PER_FOOT).toFixed(2) }), [input.widthFt, input.depthFt]);
  const brief = useMemo((): Brief => ({
    ...sampleBrief, bedrooms: input.bedrooms, floors: input.floors === 0 ? undefined : input.floors,
    mustHaves: input.wishes.split(/[,;]/).map((wish) => wish.trim()).filter(Boolean),
  }), [input.bedrooms, input.floors, input.wishes]);
  const options = useMemo(() => layoutOptions(plot, brief, { page }), [plot, brief, page]);
  // A new plot or brief offers fresh layouts; the best one shows until the family picks another.
  const shown = chosen && options.some((o) => o.id === chosen.id) ? options.find((o) => o.id === chosen.id)! : options[0];
  const scene = testScene ? TEST_SCENES[testScene] : null;
  const house: House = scene?.house ?? shown.house;
  const test: TestResult | null = scene?.test ?? null;
  const fitsSample = Math.abs(house.plot.width - samplePlot.width) < SAMPLE_FIT && Math.abs(house.plot.depth - samplePlot.depth) < SAMPLE_FIT;

  return (
    <main className="flex h-dvh flex-col bg-page">
      <header className="flex items-center gap-3 border-b border-navy-100 px-4 py-2.5">
        <button type="button" onClick={() => setDrawerOpen(!drawerOpen)} aria-expanded={drawerOpen} aria-controls="plot-drawer"
          className="flex h-9 items-center gap-2 rounded-lg border border-navy-100 bg-white px-3 text-sm font-semibold text-navy-700 shadow-sm hover:bg-navy-50">
          <Icon name="build" />{drawerOpen ? "Hide plot and layouts" : "Plot and layouts"}
        </button>
        <span className="truncate text-sm text-navy-400">{scene ? testScene : shown.title}</span>
        <div role="radiogroup" aria-label="View" className="ml-auto flex rounded-lg border border-navy-100 bg-white p-0.5 shadow-sm">
          {MODES.map(({ id, label }) => (
            <button key={id} type="button" role="radio" aria-checked={id === mode} onClick={() => setMode(id)}
              className={`h-8 rounded-md px-3 text-sm font-medium ${id === mode ? "bg-navy-500 text-white" : "text-navy-500 hover:bg-navy-50"}`}>{label}</button>
          ))}
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        {drawerOpen && (
          <aside id="plot-drawer" className="w-80 shrink-0 space-y-5 overflow-y-auto border-r border-navy-100 p-4">
            <section className="space-y-2.5">
              <h2 className="text-sm font-semibold text-navy-700">Your plot and family</h2>
              <PlotForm value={input} onChange={(next) => { setInput(next); setPage(0); setChosen(null); setTestScene(null); }} />
            </section>
            <section className="space-y-2.5">
              <h2 className="text-sm font-semibold text-navy-700">Layouts made for this plot</h2>
              <LayoutPicker options={options} chosenId={scene ? null : shown.id}
                onChoose={(option) => { setChosen(option); setTestScene(null); }} onMore={() => { setPage(page + 1); setChosen(null); }} />
            </section>
            <details className="rounded-lg border border-navy-100 bg-white p-2.5 text-sm">
              <summary className="cursor-pointer font-semibold text-navy-500">Developer test scenes</summary>
              <div className="mt-2 flex flex-col gap-1">
                {Object.keys(TEST_SCENES).map((name) => (
                  <button key={name} type="button" aria-pressed={name === testScene} onClick={() => setTestScene(name)}
                    className="rounded-md px-2 py-1 text-left text-navy-700 hover:bg-navy-50 aria-pressed:bg-navy-500 aria-pressed:text-white">{name}</button>
                ))}
              </div>
            </details>
          </aside>
        )}
        <div className="min-w-0 flex-1">
          <World house={house} neighbours={fitsSample ? sampleNeighbours : NO_NEIGHBOURS} mode={mode} activeTest={test} />
        </div>
      </div>
    </main>
  );
}
