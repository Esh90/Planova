"use client";

/** One tool on the bar: a label, and whether it is on. */
export interface StudioTool { id: string; label: string; icon: string; active: boolean; onClick: () => void }

/** A row of tools along the bottom of the world: build it, compare, measure and so on. */
export function StudioBar({ tools }: { tools: StudioTool[] }) {
  if (tools.length === 0) return null;
  return (
    <div role="toolbar" aria-label="World tools"
      className="absolute bottom-3 left-1/2 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 gap-1.5 overflow-x-auto rounded-xl bg-navy-900/80 p-1.5 shadow-lg backdrop-blur">
      {tools.map((tool) => (
        <button key={tool.id} type="button" onClick={tool.onClick} aria-pressed={tool.active}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${tool.active ? "bg-sand-500 text-navy-900" : "text-sand-50 hover:bg-navy-700"}`}>
          <span aria-hidden>{tool.icon}</span>{tool.label}
        </button>
      ))}
    </div>
  );
}
