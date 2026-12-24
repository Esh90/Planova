"use client";

import type { LayoutOption } from "@/core/layout/layoutOptions";
import { PlanThumbnail } from "./PlanThumbnail";

interface Props { options: LayoutOption[]; chosenId: string | null; onChoose: (option: LayoutOption) => void; onMore: () => void }

/**
 * Plans made for this plot and family, best first, each with why it suits them. Choosing one opens
 * it; if none feels right, "Show other layouts" brings the next best.
 */
export function LayoutPicker({ options, chosenId, onChoose, onMore }: Props) {
  return (
    <section aria-label="Layouts for your plot" className="flex flex-col gap-2.5">
      {options.map((option, i) => (
        <button key={option.id} type="button" onClick={() => onChoose(option)} aria-pressed={option.id === chosenId}
          className={`flex gap-3 rounded-xl border bg-white p-2.5 text-left shadow-sm transition hover:border-sand-500 ${option.id === chosenId ? "border-sand-500 ring-2 ring-sand-300" : "border-navy-100"}`}>
          <PlanThumbnail house={option.house} className="h-24 w-16 shrink-0" />
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="text-sm font-semibold text-navy-700">{option.title}</span>
              {i === 0 && <span className="rounded-full bg-sand-100 px-1.5 py-0.5 text-[10px] font-semibold text-sand-900">Best fit</span>}
            </span>
            <span className="block text-xs text-navy-400">{option.summary}</span>
            <ul className="mt-1 space-y-0.5 text-[11px] text-navy-500">
              {option.reasons.map((reason) => <li key={reason}>· {reason}</li>)}
            </ul>
          </span>
        </button>
      ))}
      <button type="button" onClick={onMore}
        className="rounded-lg border border-navy-100 bg-white px-3 py-2 text-sm font-semibold text-navy-500 hover:bg-navy-50">
        Not quite right? Show other layouts
      </button>
    </section>
  );
}
