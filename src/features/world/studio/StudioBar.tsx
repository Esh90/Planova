"use client";

import type { ReactNode } from "react";
import { Icon, type IconName } from "../ui/Icon";

/** One tool on the bar: a label, and whether it is on. */
export interface StudioTool { id: string; label: string; icon: IconName; active: boolean; onClick: () => void }

/**
 * A column of tools down the left edge of the world: build it, try styles, compare, measure.
 * An open tool's panel shows beside it.
 */
export function StudioBar({ tools, panel }: { tools: StudioTool[]; panel?: ReactNode }) {
  if (tools.length === 0) return null;
  return (
    <div className="absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
      <div role="toolbar" aria-label="World tools" aria-orientation="vertical"
        className="flex flex-col gap-1 rounded-xl bg-navy-900/80 p-1.5 shadow-lg backdrop-blur">
        {tools.map((tool) => (
          <button key={tool.id} type="button" onClick={tool.onClick} aria-pressed={tool.active}
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold ${tool.active ? "bg-sand-500 text-navy-900" : "text-sand-50 hover:bg-navy-700"}`}>
            <Icon name={tool.icon} />{tool.label}
          </button>
        ))}
      </div>
      {panel}
    </div>
  );
}
