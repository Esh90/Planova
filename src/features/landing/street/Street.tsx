"use client";

import dynamic from "next/dynamic";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { classNames, Segmented } from "@/ui";
import type { GroundDrawing } from "./drawing";
import type { Camera } from "./StreetMap";

const StreetMap = dynamic(() => import("./StreetMap").then((module) => module.StreetMap), { ssr: false });

export interface Scene {
  id: string;
  camera: Camera;
  drawing: GroundDrawing;
  words: ReactNode;
  /** The same view after a proven fix. */
  fixed?: { drawing: GroundDrawing; words: ReactNode };
}

const OPTIONS = [{ id: "plan", label: "As planned" }, { id: "fix", label: "With the fix" }] as const;

const PLACE: Record<Camera["words"], string> = {
  bottom: "items-end pb-16 lg:pb-14",
  left: "items-end pb-14 lg:items-center lg:pb-0",
  right: "items-end pb-14 lg:items-center lg:justify-end lg:pb-0",
};
/** Scenes over one real street. The camera moves to each scene as it is scrolled into view. */
export function Street({ scenes, children }: { scenes: Scene[]; children: ReactNode }) {
  const [active, setActive] = useState(0);
  const [showFix, setShowFix] = useState(false);
  const [ready, setReady] = useState(false);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const markReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    // A scene becomes active when it crosses the middle of the screen.
    const observer = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      setActive(sections.current.indexOf(target as HTMLElement));
      setShowFix(false);
    }), { rootMargin: "-50% 0px -50% 0px" });
    sections.current.forEach((section) => { if (section) observer.observe(section); });
    return () => observer.disconnect();
  }, []);

  const scene = scenes[active];
  return (
    <div className="relative bg-navy-900 text-white">
      <div className="sticky top-0 h-lvh overflow-hidden">
        <div className={classNames("absolute inset-0 transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}>
          <StreetMap camera={scene.camera} drawing={showFix && scene.fixed ? scene.fixed.drawing : scene.drawing} onReady={markReady} />
        </div>
      </div>
      <div className="relative -mt-[100lvh]">
        {children}
        {scenes.map(({ id, camera, words, fixed }, index) => {
          const fixedHere = showFix && index === active;
          return (
            <section key={id} id={id} ref={(element) => { sections.current[index] = element; }}
              className={classNames("relative flex min-h-svh px-5 pt-[45svh] sm:px-8 lg:px-12 lg:pt-28", index > 0 && "lg:min-h-[130svh]", PLACE[camera.words])}>
              <div className={classNames("w-full transition-opacity duration-500", index !== active && "opacity-0 focus-within:opacity-100", camera.words !== "bottom" && "max-w-[33rem]")}>
                <div aria-live="polite">{fixedHere && fixed ? fixed.words : words}</div>
                {fixed && (
                  <Segmented label="House plan" value={fixedHere ? "fix" : "plan"} options={OPTIONS} onChange={(pick) => { setActive(index); setShowFix(pick === "fix"); }} className="mt-8 w-full max-w-xs" />
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
