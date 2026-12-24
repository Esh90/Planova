"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { House, TestResult, WorldMode } from "@/core/contracts";
import { guestPrivacyFail, guestPrivacyPass, neighbourViewFail, sampleBrief, sampleHouse, sampleHouseUpstairs, sampleNeighbours, samplePlot } from "@/core/fixtures";
import { applyPatch } from "@/core/layout/applyPatch";
import { generateHouse } from "@/core/layout/generateHouse";
import { Icon } from "./ui/Icon";

const World = dynamic(() => import("./index").then((module) => module.World), { ssr: false });

const WIDE_PLOT = { ...samplePlot, width: 10.7, depth: 19.8 };
/** Any real place other than the sample, to try the satellite ground. */
const REAL_PLOT = { ...samplePlot, center: { lat: 33.7077, lng: 73.0502 }, bearingDeg: 30, address: "Test plot" };

/** The sample after a verified fix, or unchanged if the fix were ever refused. */
function fixed(house: House, ...ops: Parameters<typeof applyPatch>[1]["ops"]): House {
  const result = applyPatch(house, { reason: "sandbox", ops });
  return result.ok ? result.value : house;
}

const neighbourFixed: TestResult = {
  ...neighbourViewFail, status: "pass", title: "Your neighbour can no longer see in", detail: "A slatted privacy screen blocks the view.",
  evidence: { ...neighbourViewFail.evidence, rays: neighbourViewFail.evidence.rays?.map((ray) => ({ ...ray, blocked: true })) },
};

const SCENES: Record<string, { house: House; test: TestResult | null }> = {
  "Sample house": { house: sampleHouse, test: null },
  "Guest problem": { house: sampleHouse, test: guestPrivacyFail },
  "Guest fixed": { house: fixed(sampleHouse, { op: "moveDoor", openingId: "d-wash", toRoomId: "hall" }), test: guestPrivacyPass },
  "Neighbour problem": { house: sampleHouseUpstairs, test: neighbourViewFail },
  "Neighbour fixed": {
    house: fixed(sampleHouseUpstairs, { op: "setScreen", openingId: "w-upper", screen: "slatted" }), test: neighbourFixed,
  },
  "Generated 25 x 45": { house: generateHouse(samplePlot, sampleBrief), test: null },
  "Generated 35 x 65, two floors": {
    house: generateHouse(WIDE_PLOT, { ...sampleBrief, bedrooms: 4, washrooms: 3, floors: 2 }),
    test: null,
  },
  "Real plot (satellite)": { house: generateHouse(REAL_PLOT, sampleBrief), test: null },
  "Modern, two floors": { house: generateHouse(samplePlot, { ...sampleBrief, style: "modern", floors: 2, bedrooms: 3 }), test: null },
  "L-shaped with garden": {
    house: generateHouse(WIDE_PLOT, { ...sampleBrief, style: "modern", floors: undefined, bedrooms: 3, mustHaves: ["L-shaped with a garden"] }), test: null,
  },
  "Courtyard house": {
    house: generateHouse(WIDE_PLOT, { ...sampleBrief, style: "warm-minimal", floors: undefined, bedrooms: 3, mustHaves: ["courtyard"] }), test: null,
  },
  "Mediterranean, front lawn": {
    house: generateHouse(samplePlot, { ...sampleBrief, floors: 2, bedrooms: 3, mustHaves: ["Spanish style", "front lawn"] }), test: null,
  },
  "Industrial, back garden": {
    house: generateHouse(WIDE_PLOT, { ...sampleBrief, floors: 2, bedrooms: 4, mustHaves: ["industrial exposed brick", "big back garden"] }), test: null,
  },
  "Contemporary dark": {
    house: generateHouse(samplePlot, { ...sampleBrief, floors: 2, bedrooms: 3, mustHaves: ["a dark facade"] }), test: null,
  },
  "Classic, two floors": { house: generateHouse(samplePlot, { ...sampleBrief, style: "classic", floors: 2, bedrooms: 3 }), test: null },
  "Corner plot": { house: generateHouse(WIDE_PLOT, { ...sampleBrief, style: "modern", floors: undefined, bedrooms: 3, mustHaves: ["corner plot"] }), test: null },
  "Side entrance": { house: generateHouse(WIDE_PLOT, { ...sampleBrief, floors: 2, bedrooms: 3, mustHaves: ["side entrance"] }), test: null },
  "Open plan": { house: generateHouse(WIDE_PLOT, { ...sampleBrief, floors: undefined, bedrooms: 2, mustHaves: ["open plan, no corridor"] }), test: null },
  "Open plan corner, two floors": {
    house: generateHouse(WIDE_PLOT, { ...sampleBrief, floors: 2, bedrooms: 4, washrooms: 3, mustHaves: ["open plan", "corner plot", "dark facade"] }), test: null,
  },
};
const MODES: { id: WorldMode; label: string }[] = [{ id: "orbit", label: "Overview" }, { id: "walk", label: "Walk" }, { id: "avatar", label: "Avatar" }];

/** The scenes in the picker, in groups. Every scene above appears in exactly one. */
const GROUPS: { label: string; scenes: string[] }[] = [
  { label: "Sample and family tests", scenes: ["Sample house", "Guest problem", "Guest fixed", "Neighbour problem", "Neighbour fixed"] },
  { label: "Plan shapes", scenes: ["Generated 25 x 45", "Generated 35 x 65, two floors", "L-shaped with garden", "Courtyard house", "Corner plot", "Side entrance", "Open plan", "Open plan corner, two floors", "Real plot (satellite)"] },
  { label: "Styles", scenes: ["Modern, two floors", "Classic, two floors", "Mediterranean, front lawn", "Industrial, back garden", "Contemporary dark"] },
];
const NO_NEIGHBOURS: typeof sampleNeighbours = [];

/** Development page for building the 3D world without the rest of the app. */
export function WorldSandbox() {
  const [scene, setScene] = useState("Sample house");
  const [mode, setMode] = useState<WorldMode>("orbit");
  const { house, test } = SCENES[scene];
  // The sample neighbours fit the sample plot only; larger test plots stand on their own.
  const fitsSample = house.plot.width === samplePlot.width && house.plot.depth === samplePlot.depth;
  return (
    <main className="flex h-dvh flex-col">
      <nav className="flex flex-wrap items-center gap-3 border-b border-navy-100 bg-page px-4 py-2.5">
        <span className="text-sm font-semibold text-navy-500">3D world</span>
        <label className="relative flex items-center">
          <span className="sr-only">Scene</span>
          <select value={scene} onChange={(event) => setScene(event.target.value)}
            className="h-9 min-w-64 appearance-none rounded-lg border border-navy-100 bg-white pl-3 pr-9 text-sm font-medium text-navy-700 shadow-sm focus:outline-2 focus:outline-sand-500">
            {GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.scenes.map((name) => <option key={name} value={name}>{name}</option>)}
              </optgroup>
            ))}
          </select>
          <Icon name="chevron" className="pointer-events-none absolute right-2.5 size-4 text-navy-400" />
        </label>
        <div role="radiogroup" aria-label="View" className="flex rounded-lg border border-navy-100 bg-white p-0.5 shadow-sm">
          {MODES.map(({ id, label }) => (
            <button key={id} type="button" role="radio" aria-checked={id === mode} onClick={() => setMode(id)}
              className={`h-8 rounded-md px-3 text-sm font-medium ${id === mode ? "bg-navy-500 text-white" : "text-navy-500 hover:bg-navy-50"}`}>{label}</button>
          ))}
        </div>
      </nav>
      <div className="min-h-0 flex-1"><World house={house} neighbours={fitsSample ? sampleNeighbours : NO_NEIGHBOURS} mode={mode} activeTest={test} /></div>
    </main>
  );
}
