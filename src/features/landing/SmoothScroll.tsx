"use client";

import { useEffect } from "react";

/** The page's own links glide to their section, while the landing page is open, unless less motion is asked for. */
export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = document.documentElement;
    page.style.scrollBehavior = "smooth";
    return () => { page.style.scrollBehavior = ""; };
  }, []);
  return null;
}
