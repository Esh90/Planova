import type { ReactNode } from "react";
import { classNames } from "@/ui";
import { RISE } from "./glass";

interface OpeningScreenProps { onExplore: () => void; onDemo: () => void; children: ReactNode }

const LINK = "rounded-sm py-1 underline decoration-white/45 underline-offset-[5px] transition-colors hover:text-sand-500 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/** The first thing in the studio: one question over a real place. */
export function OpeningScreen({ onExplore, onDemo, children }: OpeningScreenProps) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-start bg-linear-to-b from-navy-900/85 via-navy-900/55 via-45% to-transparent to-75% px-5 pt-21 text-white lg:justify-center lg:bg-linear-100 lg:from-navy-900/85 lg:via-navy-900/45 lg:via-38% lg:to-66% lg:px-14 lg:pt-0">
      <h1 className={classNames(RISE, "text-[clamp(2.8125rem,4.6vw,4.625rem)] font-medium leading-[1.02] tracking-[-0.035em]")}>Where will<br />you build?</h1>
      <div className={classNames(RISE, "relative z-10 mt-7 w-full max-w-148 delay-150")}>{children}</div>
      <p className={classNames(RISE, "mt-4 flex flex-wrap gap-x-7 font-medium delay-300")}>
        <button type="button" onClick={onExplore} className={LINK}>Choose on the map</button>
        <button type="button" onClick={onDemo} className={LINK}>Show me a demo plot</button>
      </p>
    </div>
  );
}
