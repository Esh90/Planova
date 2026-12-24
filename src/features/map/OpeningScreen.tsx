import Image from "next/image";
import type { ReactNode } from "react";
import { classNames } from "@/ui";
import { RISE } from "./glass";
import forest from "./pictures/forest.jpg";
import house from "./pictures/house.jpg";

interface OpeningScreenProps { onExplore: () => void; onDemo: () => void; children: ReactNode }

const LINK = "border-b-[1.5px] border-current pb-0.5 leading-tight transition-colors hover:text-sand-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
/** The design is drawn on a page of 1523 by 1033. One --u is one unit of that drawing on this screen. */
const DRAWING = "[--u:min(100vw/1523,100svh/1033)]";
/** The frame keeps the shape of the picture, so the house is never cut on a very wide screen. */
const FRAME = "mx-4 mt-[8svh] mb-[6svh] lg:mx-auto lg:mt-[17.6svh] lg:mb-[8.8svh] lg:w-[min(79.5vw,73.6svh*1.75)] lg:-left-[calc(var(--u)*6)]";

/** The first thing in the studio: one question, and a house that already stands. */
export function OpeningScreen({ onExplore, onDemo, children }: OpeningScreenProps) {
  return (
    <div className={classNames("fixed inset-0 z-30 overflow-y-auto bg-navy-900 text-white", DRAWING)}>
      <Image src={forest} alt="" fill sizes="100vw" placeholder="blur" preload className="fixed! object-cover" />
      <div className="relative flex min-h-[max(100svh,36rem)] flex-col">
        <section className={classNames("relative flex-1", FRAME, RISE)}>
          <div className="absolute inset-0 overflow-hidden rounded-[1.75rem] border-2 border-sand-50 lg:rounded-[calc(var(--u)*30)]">
            <Image src={house} alt="A modern house on a green hill at dusk, with its lights on" fill sizes="(orientation: portrait) 180svh, 80vw" placeholder="blur" preload
              className="object-cover object-[68%_0] transition-[scale] duration-[2400ms] ease-out starting:scale-105 motion-reduce:transition-none lg:object-top" />
          </div>
          <div className="relative px-5 pt-8 text-base lg:px-[calc(var(--u)*62)] lg:pt-[calc(var(--u)*47)] lg:text-[length:max(1rem,var(--u)*20.5)]">
            <h1 className={classNames(RISE, "text-[clamp(2.75rem,13vw,4.5rem)] font-[550] leading-[0.95] tracking-[-0.005em] delay-200 lg:text-[length:calc(var(--u)*100)]")}>Where will<br />you build?</h1>
            <div className={classNames(RISE, "relative z-10 mt-6 max-w-[32em] delay-300 lg:mt-[calc(var(--u)*28)]")}>{children}</div>
            <p className={classNames(RISE, "mt-6 flex flex-wrap gap-x-6 lg:gap-x-[2.2em] gap-y-3 font-medium delay-400 lg:mt-[calc(var(--u)*27)] lg:text-[0.96em]")}>
              <button type="button" onClick={onExplore} className={LINK}>Choose on the map</button>
              <button type="button" onClick={onDemo} className={LINK}>Show me a demo plot</button>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
