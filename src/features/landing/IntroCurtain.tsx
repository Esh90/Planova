"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { INTRO_SEEN } from "./content";

/** When the curtain has opened, in milliseconds, and when the opening behind it has finished. */
const OPENED_MS = 2500;
const SETTLED_MS = 4600;

const delay = (seconds: number) => ({ "--lp-delay": `${seconds}s` }) as CSSProperties;

/**
 * The first moment on the site: a house draws itself in lines, its lights come on, the name comes into
 * focus, then the screen opens like a curtain onto the house at dusk. A click skips it. The page only
 * draws it on a first visit, and nobody who asks for less motion sees it.
 */
export function IntroCurtain() {
  const curtain = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A session cookie: a new visit tomorrow, or in a new window, plays the opening again.
    document.cookie = `${INTRO_SEEN}=1; path=/; SameSite=Lax`;
    const opened = setTimeout(() => { if (curtain.current) curtain.current.hidden = true; }, OPENED_MS);
    // The opening behind the curtain waits for it; once that has played, nothing needs to wait any more.
    const settled = setTimeout(() => curtain.current?.closest("[data-intro]")?.removeAttribute("data-intro"), SETTLED_MS);
    return () => { clearTimeout(opened); clearTimeout(settled); };
  }, []);

  return (
    <div ref={curtain} aria-hidden="true" onClick={() => { if (curtain.current) curtain.current.hidden = true; }} className="lp-curtain fixed inset-0 z-[100] cursor-pointer">
      <div className="lp-curtain-top absolute inset-x-0 top-0 h-1/2 bg-navy-950" />
      <div className="lp-curtain-bottom absolute inset-x-0 bottom-0 h-1/2 bg-navy-950" />
      <div className="lp-curtain-mark absolute inset-0 grid place-items-center">
        <div className="flex flex-col items-center gap-7">
          <svg viewBox="0 0 120 100" className="w-28 fill-none stroke-sand-300 sm:w-32" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path pathLength={1} className="lp-draw" style={delay(0.1)} d="M8 50L60 12l52 38" />
            <path pathLength={1} className="lp-draw" style={delay(0.35)} d="M20 42v48h80V42" />
            <path pathLength={1} className="lp-draw" style={delay(0.6)} d="M53 90V66h14v24" />
            <path pathLength={1} className="lp-draw" style={delay(0.7)} d="M30 56h13v11H30z" />
            <path pathLength={1} className="lp-draw" style={delay(0.75)} d="M77 56h13v11H77z" />
            {/* The lights come on, as in the photo the curtain opens onto. */}
            <path className="lp-glow fill-plot stroke-none" style={delay(1)} d="M31 57h11v9H31zM78 57h11v9H78z" />
          </svg>
          <p className="lp-word text-[clamp(1.75rem,4vw,2.75rem)] font-medium leading-none tracking-[0.012em] text-sand-50">PLANOVA</p>
          <span className="lp-sweep block h-px w-44 bg-plot" />
        </div>
      </div>
    </div>
  );
}
