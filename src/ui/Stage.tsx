import type { ReactNode } from "react";
import { classNames } from "./classNames";

interface StageProps {
  /** The big picture of the step: the map, the conversation, the plan or the house. */
  children: ReactNode;
  panel?: ReactNode;
  /** Gives the picture the larger part of a phone screen. */
  tall?: boolean;
}

/** The layout of every studio step: one large rounded stage, with a white panel resting on it. */
export function Stage({ children, panel, tall = false }: StageProps) {
  return (
    <div className="relative isolate flex h-full min-h-0 flex-col overflow-hidden rounded-[1.375rem] bg-navy-900 lg:flex-row lg:rounded-[1.625rem]">
      <div className={classNames("relative min-h-0 min-w-0 lg:flex-1", tall ? "flex-[3]" : "flex-[2]")}>{children}</div>
      {panel && (
        <div className={classNames("relative z-10 min-h-0 overflow-hidden rounded-t-2xl bg-white shadow-2xl lg:my-3 lg:mr-3 lg:w-[25rem] lg:flex-none lg:rounded-[1.125rem]", tall ? "flex-[2]" : "flex-[3]")}>{panel}</div>
      )}
    </div>
  );
}
