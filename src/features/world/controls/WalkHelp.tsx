"use client";

import { type ReactNode, useState } from "react";
import { classNames } from "@/ui";
import { BAR, BAR_ITEM, CARD } from "../ui/look";

/** Where the card sits: top right on phones, clear of the tools button; top left on wide screens, above the studio tools and clear of the turn bar. */
const PLACE = "absolute right-3 top-3 lg:left-6 lg:right-auto lg:top-5";
/** The same width at which the studio puts its panel beside the view. */
const WIDE = "(min-width: 64rem)";

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid min-w-6 place-items-center rounded-md border border-b-2 border-navy-100 bg-sand-50 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-navy-900">
      {children}
    </kbd>
  );
}

/** Two keys that do the same thing, such as W and the up arrow. */
const Or = () => <span aria-hidden className="self-center text-[11px] text-navy-300">/</span>;

function Row({ keys, label }: { keys: ReactNode; label: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex gap-1">{keys}</span>
      <span className="text-xs text-navy-500">{label}</span>
    </div>
  );
}

/**
 * A small card of controls at the top of the view. It can be folded away to a single button, and
 * shows touch instructions instead on phones and tablets.
 */
function HelpCard({ title, children, touch }: { title: string; children: ReactNode; touch: string }) {
  // Open on wide screens; on phones it starts folded, so it never covers the view.
  const [open, setOpen] = useState(() => typeof window === "undefined" || window.matchMedia(WIDE).matches);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-label={`Show ${title.toLowerCase()}`}
        className={classNames(PLACE, BAR, BAR_ITEM, "text-navy-500 hover:text-navy-900")}>
        {title}
      </button>
    );
  }
  return (
    <section aria-label={title} className={classNames(PLACE, CARD, "max-w-[calc(100%-1.5rem)] p-3 lg:w-auto")}>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full px-2.5 py-1 text-xs font-medium text-navy-500 transition-colors hover:bg-navy-50">
          Hide
        </button>
      </div>
      <div className="grid gap-x-5 gap-y-1.5 pointer-coarse:hidden lg:grid-cols-2">{children}</div>
      <p className="hidden text-xs text-navy-500 pointer-coarse:block">{touch}</p>
    </section>
  );
}

/** Controls for walking through the house. */
export function WalkHelp() {
  return (
    <HelpCard title="Walking controls" touch="Drag to look around. Use the circle to walk and the buttons to turn or look up and down.">
      <Row keys={<><Key>W</Key><Or /><Key>↑</Key></>} label="Walk forward" />
      <Row keys={<><Key>S</Key><Or /><Key>↓</Key></>} label="Walk back" />
      <Row keys={<><Key>A</Key><Or /><Key>D</Key></>} label="Step left or right" />
      <Row keys={<><Key>←</Key><Or /><Key>Q</Key><Key>→</Key><Or /><Key>E</Key></>} label="Turn" />
      <Row keys={<><Key>R</Key><Or /><Key>F</Key></>} label="Look up or down" />
      <Row keys={<Key>Shift</Key>} label="Hurry" />
      <Row keys={<Key>Drag</Key>} label="Look around" />
    </HelpCard>
  );
}

/** Controls for watching someone walk. */
export function AvatarHelp() {
  return (
    <HelpCard title="Camera controls" touch="Drag to look round them and pinch to zoom.">
      <Row keys={<Key>Drag</Key>} label="Look round them" />
      <Row keys={<Key>Scroll</Key>} label="Zoom in and out" />
      <Row keys={<Key>Double-click</Key>} label="Reset the view" />
    </HelpCard>
  );
}
