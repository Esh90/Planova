"use client";

import { type ReactNode, useEffect, useState } from "react";
import { classNames } from "@/ui";
import { FOCUS_RING, GLASS_PILL } from "../ui/look";

/** Top centre of the view, small, clear of the tools on the left and the panel on the right. */
const PLACE = "absolute left-1/2 top-3 z-10 w-max -translate-x-1/2 lg:top-4";
/** The hint shows for this long, in milliseconds, then folds to a small "?" that brings it back. */
const SHOWN_MS = 7000;

function Key({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-b-2 border-navy-100 bg-white px-1 font-sans text-[10.5px] font-semibold leading-4 text-navy-900">{children}</kbd>;
}

/** One action: its keys, then what they do. */
function Tip({ keys, children }: { keys: ReactNode; children: string }) {
  return <span className="flex items-center gap-1 whitespace-nowrap"><span className="flex gap-0.5">{keys}</span>{children}</span>;
}

/**
 * A one-line hint at the top of the view. It folds away by itself after a few seconds, or with its
 * close button, into a small "?" button. Phones and tablets get touch instructions instead.
 */
function HelpLine({ title, children, touch }: { title: string; children: ReactNode; touch: string }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [open]);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-label={`Show ${title.toLowerCase()}`} title={title}
        className={classNames(PLACE, GLASS_PILL, FOCUS_RING, "grid size-8 place-items-center text-sm font-semibold text-navy-700 hover:text-navy-950")}>
        ?
      </button>
    );
  }
  return (
    <section aria-label={title} className={classNames(PLACE, GLASS_PILL, "flex max-w-[calc(100%-1.5rem)] items-center gap-3 py-1.5 pl-3.5 pr-1.5 text-[12px] text-navy-700")}>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 pointer-coarse:hidden">{children}</span>
      <span className="hidden pointer-coarse:inline">{touch}</span>
      <button type="button" onClick={() => setOpen(false)} aria-label={`Hide ${title.toLowerCase()}`}
        className={classNames(FOCUS_RING, "grid size-6 shrink-0 place-items-center rounded-full text-navy-400 hover:bg-navy-50 hover:text-navy-900")}>×</button>
    </section>
  );
}

/** Controls for walking through the house. */
export function WalkHelp() {
  return (
    <HelpLine title="Walking controls" touch="Drag to look, use the circle to walk.">
      <Tip keys={<><Key>W</Key><Key>↑</Key></>}>walk</Tip>
      <Tip keys={<><Key>S</Key><Key>↓</Key></>}>back</Tip>
      <Tip keys={<><Key>A</Key><Key>D</Key></>}>step</Tip>
      <Tip keys={<><Key>←</Key><Key>→</Key></>}>turn</Tip>
      <Tip keys={<><Key>R</Key><Key>F</Key></>}>look up, down</Tip>
      <Tip keys={<Key>Shift</Key>}>hurry</Tip>
    </HelpLine>
  );
}

/** Controls for watching someone walk. */
export function AvatarHelp() {
  return (
    <HelpLine title="Camera controls" touch="Drag to look round, pinch to zoom.">
      <Tip keys={<Key>Drag</Key>}>look round</Tip>
      <Tip keys={<Key>Scroll</Key>}>zoom</Tip>
      <Tip keys={<Key>Double-click</Key>}>reset view</Tip>
    </HelpLine>
  );
}
