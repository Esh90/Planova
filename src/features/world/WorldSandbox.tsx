"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { WorldMode } from "@/core/contracts";
import { guestPrivacyFail, guestPrivacyPass, neighbourViewFail, sampleHouse, sampleHouseUpstairs, sampleNeighbours } from "@/core/fixtures";

const World = dynamic(() => import("./index").then((module) => module.World), { ssr: false });

const SCENES = {
  "Sample house": { house: sampleHouse, test: null },
  "Guest problem": { house: sampleHouse, test: guestPrivacyFail },
  "Guest fixed": { house: sampleHouse, test: guestPrivacyPass },
  "Neighbour problem": { house: sampleHouseUpstairs, test: neighbourViewFail },
} as const;
const MODES: WorldMode[] = ["orbit", "walk", "avatar"];

/** Development page for building the 3D world without the rest of the app. */
export function WorldSandbox() {
  const [scene, setScene] = useState<keyof typeof SCENES>("Sample house");
  const [mode, setMode] = useState<WorldMode>("orbit");
  const { house, test } = SCENES[scene];
  return (
    <main className="flex h-dvh flex-col">
      <nav className="flex flex-wrap gap-2 p-3">
        {(Object.keys(SCENES) as (keyof typeof SCENES)[]).map((name) => (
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
