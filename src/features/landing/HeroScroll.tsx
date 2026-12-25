"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * The opening section, which tells its layers how far the page has scrolled past it, so the photo,
 * the name and the words can move at different speeds. Once it is off the screen it stops updating.
 */
export function HeroScroll({ className, children }: { className: string; children: ReactNode }) {
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const hero = header.current;
    if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const height = hero.offsetHeight;
      const y = Math.min(scrollY, height);
      if (y === last) return;
      last = y;
      hero.style.setProperty("--hero-y", `${y}px`);
      hero.style.setProperty("--hero-p", String(y / height));
    };
    const request = () => { frame ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", request); removeEventListener("resize", request); };
  }, []);
  return <header ref={header} className={className}>{children}</header>;
}
