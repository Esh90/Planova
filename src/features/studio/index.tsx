"use client";

import dynamic from "next/dynamic";
import { useProject } from "@/store/project";

const World = dynamic(() => import("@/features/world").then((module) => module.World), { ssr: false });

/** Placeholder until the full flow (map, chat, floor plan, tests) replaces it. */
export function Studio() {
  const { house, neighbours, mode, activeTest, loadSample } = useProject();
  if (house) {
    return <main className="h-dvh"><World house={house} neighbours={neighbours} mode={mode} activeTest={activeTest} /></main>;
  }
  return (
    <main className="grid min-h-dvh place-items-center">
      <button type="button" onClick={loadSample} className="rounded-lg bg-sand-500 px-5 py-3 font-semibold text-navy-900">
        Try a sample house
      </button>
    </main>
  );
}
