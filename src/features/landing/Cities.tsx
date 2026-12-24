"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Button, classNames, FIELD, Icon } from "@/ui";
import type { Camera } from "./scenery/path";

const CityMap = dynamic(() => import("./scenery/CityMap").then((module) => module.CityMap), { ssr: false });

const CITIES: { name: string; camera: Camera }[] = [
  { name: "Lahore", camera: { center: [74.3107, 31.5881], zoom: 15.4, pitch: 64, bearing: 60 } },
  { name: "Karachi", camera: { center: [67.03, 24.822], zoom: 14.9, pitch: 48, bearing: 215 } },
  { name: "Quetta", camera: { center: [67.005, 30.2], zoom: 13.2, pitch: 74, bearing: 60 } },
  { name: "Peshawar", camera: { center: [71.4275, 33.984], zoom: 14, pitch: 72, bearing: 285 } },
  { name: "Islamabad", camera: { center: [73.0372, 33.7298], zoom: 14.8, pitch: 70, bearing: 10 } },
];
const NEXT_CITY_MS = 12_000;

export function Cities() {
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [chosen, setChosen] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!section.current) return;
    // The map starts loading one screen early, so it is there on arrival.
    const early = new IntersectionObserver(([{ isIntersecting }]) => { if (isIntersecting) setNear(true); }, { rootMargin: "100% 0px" });
    const seen = new IntersectionObserver(([{ isIntersecting }]) => setVisible(isIntersecting), { threshold: 0.4 });
    early.observe(section.current);
    seen.observe(section.current);
    return () => { early.disconnect(); seen.disconnect(); };
  }, []);

  useEffect(() => {
    if (!visible || chosen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex((current) => (current + 1) % CITIES.length), NEXT_CITY_MS);
    return () => clearTimeout(timer);
  }, [visible, chosen, index]);

  return (
    <section ref={section} id="start" className="relative flex h-svh min-h-[36rem] flex-col justify-end overflow-hidden bg-navy-900 px-5 pb-20 text-white sm:px-8 lg:px-12 lg:pb-14">
      <div className="absolute inset-0">{near && <CityMap camera={CITIES[index].camera} />}</div>
      <div className="relative flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full max-w-lg">
          <h2 className="text-balance text-[clamp(1.875rem,3.2vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.025em]">Where will you build?</h2>
          <form action="/studio" className="mt-6 flex gap-2">
            <label htmlFor="find" className="sr-only">Address, area or city</label>
            <input id="find" name="find" required maxLength={200} placeholder="Address, area or city" className={classNames(FIELD, "min-h-12 min-w-0 flex-1")} />
            <Button type="submit" variant="primary" className="min-h-12"><Icon name="search" className="size-4" />Find my plot</Button>
          </form>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-1" aria-label="See a city">
          {CITIES.map(({ name }, city) => (
            <li key={name}>
              <button type="button" aria-pressed={city === index} onClick={() => { setChosen(true); setIndex(city); }}
                className={classNames("border-b-2 py-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-500",
                  city === index ? "border-sand-500 text-white" : "border-transparent text-navy-100 hover:text-white")}>{name}</button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
