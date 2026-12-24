import type { ReactNode } from "react";
import { classNames } from "./classNames";

interface PanelProps { title: string; intro?: ReactNode; children: ReactNode; footer?: ReactNode; className?: string }

/** The side panel of a step. The main action stays in view at the bottom while the rest scrolls. */
export function Panel({ title, intro, children, footer, className }: PanelProps) {
  return (
    <aside className={classNames("flex min-h-0 flex-col border-t border-navy-100 bg-white lg:border-l lg:border-t-0", className)}>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 lg:px-7 lg:py-7">
        <h1 className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-navy-900 lg:text-[1.75rem]">{title}</h1>
        {intro && <p className="mt-2 leading-relaxed text-navy-400">{intro}</p>}
        <div className="mt-6 space-y-7">{children}</div>
      </div>
      {footer && <div className="shrink-0 space-y-2 border-t border-navy-50 px-5 py-4 lg:px-7">{footer}</div>}
    </aside>
  );
}
