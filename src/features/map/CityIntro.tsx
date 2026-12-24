"use client";

import type { ReactNode } from "react";
import { classNames } from "@/ui";
import { CITIES } from "./cityTour";

interface CityIntroProps { city: number; onCity: (index: number) => void; onExplore: () => void; onDemo: () => void; children: ReactNode }

const LINK = "py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-500";

/** The first thing in the studio: a real city from the air, and one question. */
export function CityIntro({ city, onCity, onExplore, onDemo, children }: CityIntroProps) {
  return (
    <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-navy-900/90 via-navy-900/15 via-60% to-navy-900/50 px-5 pb-16 text-white sm:px-8 lg:px-12 lg:pb-14">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full max-w-xl">
          <h1 className="text-balance text-[clamp(2.25rem,4.6vw,4.25rem)] font-medium leading-[1.04] tracking-[-0.035em]">Where will you build?</h1>
          <div className="mt-6">{children}</div>
          <p className="mt-4 flex flex-wrap gap-x-6 text-[15px]">
            <button type="button" onClick={onExplore} className={classNames(LINK, "underline decoration-white/40 underline-offset-4 hover:decoration-white")}>Choose on the map</button>
            <button type="button" onClick={onDemo} className={classNames(LINK, "underline decoration-white/40 underline-offset-4 hover:decoration-white")}>Show me a demo plot</button>
          </p>
        </div>
        <ul className="flex gap-x-6 overflow-x-auto [scrollbar-width:none]" aria-label="See a city">
          {CITIES.map(({ name }, index) => (
            <li key={name}>
              <button type="button" aria-pressed={index === city} onClick={() => onCity(index)}
                className={classNames(LINK, "border-b-2", index === city ? "border-sand-500 text-white" : "border-transparent text-navy-100 hover:text-white")}>{name}</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
