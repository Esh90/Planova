"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { House, TestResult, WorldMode } from "@/core/contracts";
import { guestPrivacyFail, guestPrivacyPass, neighbourViewFail, sampleBrief, sampleHouse, sampleHouseUpstairs, sampleNeighbours, samplePlot } from "@/core/fixtures";
import { generateHouse } from "@/core/layout/generateHouse";

const World = dynamic(() => import("./index").then((module) => module.World), { ssr: false });

const WIDE_PLOT = { ...samplePlot, width: 10.7, depth: 19.8 };
/** Any real place other than the sample, to try the satellite ground. */
const REAL_PLOT = { ...samplePlot, center: { lat: 33.7077, lng: 73.0502 }, bearingDeg: 30, address: "Test plot" };

const SCENES: Record<string, { house: House; test: TestResult | null }> = {
  "Sample house": { house: sampleHouse, test: null },
  "Guest problem": { house: sampleHouse, test: guestPrivacyFail },
  "Guest fixed": { house: sampleHouse, test: guestPrivacyPass },
  "Neighbour problem": { house: sampleHouseUpstairs, test: neighbourViewFail },
  "Generated 25 x 45": { house: generateHouse(samplePlot, sampleBrief), test: null },
  "Generated 35 x 65, two floors": {
    house: generateHouse(WIDE_PLOT, { ...sampleBrief, bedrooms: 4, washrooms: 3, floors: 2 }),
    test: null,
  },
  "Real plot (satellite)": { house: generateHouse(REAL_PLOT, sampleBrief), test: null },
};
const MODES: WorldMode[] = ["orbit", "walk", "avatar"];

/** Development page for building the 3D world without the rest of the app. */
export function WorldSandbox() {
  const [scene, setScene] = useState("Sample house");
  const [mode, setMode] = useState<WorldMode>("orbit");
  const { house, test } = SCENES[scene];
  return (
    <main className="flex h-dvh flex-col">
      <nav className="flex flex-wrap gap-2 p-3">
        {Object.keys(SCENES).map((name) => (
          <button key={name} type="button" aria-pressed={name === scene} onClick={() => setScene(name)}
            className="rounded border border-navy-100 px-3 py-1 aria-pressed:bg-navy-500 aria-pressed:text-white">{name}</button>
        ))}
        {MODES.map((name) => (
          <button key={name} type="button" aria-pressed={name === mode} onClick={() => setMode(name)}
            className="rounded border border-sand-300 px-3 py-1 aria-pressed:bg-sand-500 aria-pressed:text-navy-900">{name}</button>
        ))}
      </nav>
      <div className="min-h-0 flex-1"><World house={house} neighbours={sampleNeighbours} mode={mode} activeTest={test} /></div>
    </main>
  );
}
