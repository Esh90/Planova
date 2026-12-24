import type { ReactNode } from "react";
import { classNames } from "./classNames";

interface StageProps {
  /** The big picture of the step: the map, the conversation, the plan or the house. */
  children: ReactNode;
  panel?: ReactNode;
  /** Lets the picture run underneath the panel on a wide screen. */
  bleed?: boolean;
  /** Gives the picture the larger part of a phone screen. */
  tall?: boolean;
}

/** The layout of every studio step: one large dark stage with a white panel resting on it. */
export function Stage({ children, panel, bleed = false, tall = false }: StageProps) {
  return (
    <div className="relative flex h-full min-h-0 flex-col bg-navy-900 lg:flex-row">
      <div className={classNames("relative min-h-0 min-w-0 lg:flex-1", tall ? "flex-[3]" : "flex-[2]", bleed && "lg:absolute lg:inset-0")}>{children}</div>
      {panel && (
        <div className={classNames("relative z-10 min-h-0 overflow-hidden rounded-t-2xl bg-white shadow-2xl lg:w-[25rem] lg:flex-none lg:rounded-2xl", tall ? "flex-[2]" : "flex-[3]",
          bleed ? "lg:absolute lg:bottom-4 lg:right-4 lg:top-1" : "lg:mb-4 lg:mr-4 lg:mt-1")}>{panel}</div>
      )}
    </div>
  );
}
