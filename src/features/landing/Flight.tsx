"use client";

import dynamic from "next/dynamic";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { classNames } from "@/ui";
import { presence } from "./scenery/path";

const FlightMap = dynamic(() => import("./scenery/FlightMap").then((module) => module.FlightMap), { ssr: false });

/** Words that show while the scroll position is between `from` and `to` (0 to 1). */
export interface Caption { from: number; to: number; words: ReactNode }

const RISE_PIXELS = 24;

/** The opening of the page: scrolling flies the camera from the hills down to one plot. */
export function Flight({ captions, children }: { captions: Caption[]; children: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => setReady(true), []);

  const showWords = useCallback((progress: number) => captions.forEach(({ from, to }, index) => {
    const block = blocks.current[index];
    if (!block) return;
    const shown = presence(progress, from, to);
    block.style.opacity = String(shown);
    block.style.visibility = shown ? "visible" : "hidden";
    block.style.transform = `translateY(${progress < from ? (1 - shown) * RISE_PIXELS : (shown - 1) * RISE_PIXELS}px)`;
  }), [captions]);

  return (
    <section ref={section} className="relative h-[430svh] bg-navy-900 text-white">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className={classNames("absolute inset-0 transition-opacity duration-[1400ms]", ready ? "opacity-100" : "opacity-0")}>
          <FlightMap section={section} onProgress={showWords} onReady={markReady} />
        </div>
        {children}
        {captions.map(({ from, words }, index) => (
          <div key={from} ref={(element) => { blocks.current[index] = element; }}
            className={classNames("absolute inset-x-0 bottom-0 px-5 pb-20 sm:px-8 lg:px-12 lg:pb-14", index > 0 && "invisible opacity-0")}>
            {words}
          </div>
        ))}
      </div>
    </section>
  );
}
