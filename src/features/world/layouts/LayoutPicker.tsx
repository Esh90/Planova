"use client";

import type { LayoutOption } from "@/core/layout/layoutOptions";
import { Button, classNames } from "@/ui";
import { PlanThumbnail } from "./PlanThumbnail";

export interface LayoutChoice {
  options: LayoutOption[]; chosenId: string | null; onChoose: (option: LayoutOption) => void; onMore: () => void;
  /** False on the last page: the button then goes back to the best layouts. */
  hasMore?: boolean;
}

/**
 * Plans made for this plot and family, best first, each with why it suits them. Choosing one shows
 * it; if none feels right, "Show other layouts" brings the next best. Styled with the studio's kit.
 */
export function LayoutPicker({ options, chosenId, onChoose, onMore, hasMore = true }: LayoutChoice) {
  return (
    <div className="mt-2 flex flex-col gap-2">
      {options.map((option, i) => (
        <button key={option.id} type="button" onClick={() => onChoose(option)} aria-pressed={option.id === chosenId}
          className={classNames("flex gap-3 rounded-xl border p-2.5 text-left transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-500",
            option.id === chosenId ? "border-navy-500 bg-sand-50" : "border-navy-50 bg-white hover:border-navy-300")}>
          <PlanThumbnail house={option.house} className="h-20 w-14 shrink-0" />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-sm font-semibold text-navy-900">{option.title}</span>
              {i === 0 && <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-medium text-sand-900">Best fit</span>}
            </span>
            <span className="block text-xs text-navy-400">{option.summary}</span>
            <span className="mt-1 block text-xs leading-relaxed text-navy-500">{option.reasons.join(" · ")}</span>
          </span>
        </button>
      ))}
      <Button size="small" variant="outline" className="self-start" onClick={onMore}>{hasMore ? "Show other layouts" : "That’s every layout here. Back to the best"}</Button>
    </div>
  );
}
