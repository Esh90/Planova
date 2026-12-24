"use client";

import { type ReactNode, useState } from "react";

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid min-w-6 place-items-center rounded-md border border-navy-400 border-b-2 bg-navy-700 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-sand-50">
      {children}
    </kbd>
  );
}

function Row({ keys, label }: { keys: ReactNode; label: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="flex gap-1">{keys}</span>
      <span className="text-xs text-sand-200">{label}</span>
    </div>
  );
}

/**
 * A small card of controls at the top of the view. It can be folded away to a single button, and
 * shows touch instructions instead on phones and tablets.
 */
function HelpCard({ title, children, touch }: { title: string; children: ReactNode; touch: string }) {
  const [open, setOpen] = useState(true);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-label={`Show ${title.toLowerCase()}`}
        className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-navy-900/80 px-3 py-1.5 text-xs font-semibold text-sand-50 shadow-lg backdrop-blur hover:bg-navy-700">
        {title}
      </button>
    );
  }
  return (
    <section aria-label={title} className="absolute left-1/2 top-3 w-64 -translate-x-1/2 rounded-xl bg-navy-900/85 p-3 text-sand-50 shadow-lg backdrop-blur">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-sand-200">{title}</h2>
        <button type="button" onClick={() => setOpen(false)} className="rounded-md px-1.5 text-xs font-semibold text-sand-200 hover:bg-navy-700 hover:text-sand-50">
          Hide
        </button>
      </div>
      <div className="flex flex-col gap-1.5 pointer-coarse:hidden">{children}</div>
      <p className="hidden text-xs text-sand-100 pointer-coarse:block">{touch}</p>
    </section>
  );
}

/** Controls for walking through the house. */
export function WalkHelp() {
  return (
    <HelpCard title="Walking controls" touch="Drag to look around. Use the circle to walk and the buttons to turn or look up and down.">
      <Row keys={<><Key>W</Key><Key>S</Key></>} label="Walk forward and back" />
      <Row keys={<><Key>A</Key><Key>D</Key></>} label="Step sideways" />
      <Row keys={<><Key>←</Key><Key>→</Key></>} label="Turn" />
      <Row keys={<><Key>R</Key><Key>F</Key></>} label="Look up and down" />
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
