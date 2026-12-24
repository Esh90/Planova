"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { classNames } from "@/ui";
import { STEPS } from "./content";
import family from "./pictures/family.webp";
import plan from "./pictures/plan.webp";
import plot from "./pictures/plot.webp";

const PICTURES: Record<(typeof STEPS)[number]["id"], StaticImageData> = { plot, family, plan };
const NEXT_STEP_MS = 6000;

/** The real product, one step at a time. It moves on by itself until someone chooses a step. */
export function Product() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const chosen = useRef(false);

  useEffect(() => {
    if (!section.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([{ isIntersecting }]) => setPlaying(isIntersecting && !chosen.current), { threshold: 0.45 });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setActive((current) => (current + 1) % STEPS.length), NEXT_STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, active]);

  const choose = (index: number) => { chosen.current = true; setPlaying(false); setActive(index); };

  return (
    <section ref={section} id="how" className="mx-auto max-w-[88rem] px-5 py-20 sm:px-8 lg:px-12 lg:py-32">
      <h2 className="max-w-[20ch] text-balance text-[clamp(1.875rem,3.2vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.025em]">From an empty plot to a plan your family fits.</h2>
      <div className="mt-10 grid items-center gap-8 lg:mt-14 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-16">
        <ol className="order-2 lg:order-1">
          {STEPS.map(({ id, title, text }, index) => (
            <li key={id} className="relative">
              <button type="button" aria-pressed={index === active} onClick={() => choose(index)}
                className="w-full border-t border-navy-100 py-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-500">
                <span className={classNames("block text-xl font-medium tracking-[-0.01em] transition-colors", index === active ? "text-navy-900" : "text-navy-400")}>{title}</span>
                <span className={classNames("grid transition-[grid-template-rows,opacity] duration-500", index === active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                  <span className="overflow-hidden text-navy-400"><span className="block pt-2 leading-relaxed">{text}</span></span>
                </span>
              </button>
              <span aria-hidden="true" key={`${active}-${playing}`} style={{ animationDuration: `${NEXT_STEP_MS}ms` }}
                className={classNames("absolute left-0 top-0 h-0.5 w-full origin-left bg-sand-500", index !== active && "hidden", playing && "animate-[planova-fill_linear_both]")} />
            </li>
          ))}
        </ol>
        <div className="relative order-1 aspect-[1280/760] overflow-hidden rounded-xl bg-navy-500 shadow-[0_30px_70px_-30px] shadow-navy-900/50 lg:order-2">
          {STEPS.map(({ id, picture }, index) => (
            <Image key={id} src={PICTURES[id]} alt={picture} aria-hidden={index !== active} sizes="(min-width: 1024px) 62rem, 100vw"
              className={classNames("absolute inset-0 h-full w-full object-cover transition-[opacity,scale] duration-700 ease-out", index === active ? "scale-100 opacity-100" : "scale-[1.025] opacity-0")} />
          ))}
        </div>
      </div>
      <style>{"@keyframes planova-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }"}</style>
    </section>
  );
}
