"use client";

import { type ReactNode, useState } from "react";
import { classNames } from "@/ui";
import { Icon, type IconName } from "../ui/Icon";
import { BAR, BAR_ITEM, BAR_OFF, BAR_ON } from "../ui/look";

/** One tool on the bar: a label, and whether it is on. */
export interface StudioTool { id: string; label: string; icon: IconName; active: boolean; onClick: () => void }

/**
 * The world's tools in the studio's pill style, down the left of the view. On small screens they
 * fold into one "Tools" button. An open tool's panel shows beside them.
 */
export function StudioBar({ tools, panel }: { tools: StudioTool[]; panel?: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (tools.length === 0) return null;
  const anyOn = tools.some((tool) => tool.active);
  return (
    <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-col items-start gap-2 lg:left-6 lg:top-1/2 lg:-translate-y-1/2 lg:flex-row lg:items-center">
      <div className="flex flex-col items-start gap-2">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="world-tools"
          className={classNames(BAR, BAR_ITEM, "lg:hidden", anyOn ? "text-navy-900" : "text-navy-500")}>
          <Icon name="menu" />Tools{anyOn ? " ·" : ""}
        </button>
        <div id="world-tools" role="toolbar" aria-label="World tools" aria-orientation="vertical"
          className={classNames(BAR, "flex-col gap-0.5", open ? "flex" : "hidden lg:flex")}>
          {tools.map((tool) => (
            <button key={tool.id} type="button" onClick={tool.onClick} aria-pressed={tool.active}
              className={classNames(BAR_ITEM, "w-full text-left", tool.active ? BAR_ON : BAR_OFF)}>
              <Icon name={tool.icon} />{tool.label}
            </button>
          ))}
        </div>
      </div>
      {panel}
    </div>
  );
}
