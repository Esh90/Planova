"use client";

import { classNames } from "@/ui";
import { ARRIVE_RIGHT, FOCUS, GLASS } from "../glass";
import { CATEGORY_NAMES, LAND_CATEGORIES } from "../landKinds";

interface LandLegendProps { visible: boolean; onToggle: (visible: boolean) => void }

/** Shows or hides what the land is used for across Islamabad, with a key to the colours. */
export function LandLegend({ visible, onToggle }: LandLegendProps) {
  return (
    <div className={classNames("absolute right-2.5 top-31 z-10 w-max max-w-60 rounded-[0.8125rem] p-1 lg:right-3 lg:top-31.5", GLASS, ARRIVE_RIGHT, "delay-150")}>
      <button type="button" aria-pressed={visible} onClick={() => onToggle(!visible)}
        className={classNames("min-h-8.5 w-full rounded-[0.625rem] px-3.5 text-sm font-medium transition-colors", FOCUS, visible ? "bg-navy-800 text-white" : "hover:bg-white/60")}>
        Land use
      </button>
      {visible && (
        <ul aria-label="What the colours mean" className="max-lg:hidden grid gap-1 px-2.5 pb-2 pt-2 text-[12px] leading-tight">
          {LAND_CATEGORIES.map((category) => (
            <li key={category} className="flex items-center gap-2">
              <span aria-hidden className="size-3 shrink-0 rounded-[3px] border border-navy-900/20" style={{ backgroundColor: `var(--color-land-${category})` }} />
              {CATEGORY_NAMES[category]}
            </li>
          ))}
          <li className="mt-1 flex items-center gap-2">
            <span aria-hidden className="size-3 shrink-0 rounded-full border-2 border-navy-900 bg-plot" />
            Vacant plot
          </li>
        </ul>
      )}
    </div>
  );
}
