"use client";

import { type CSSProperties, type ElementType, type ReactNode, useEffect, useRef } from "react";

type Variant = "up" | "fade" | "scale" | "wipe";

/** One watcher for the whole page: each block is shown once, the first time it comes into view. */
const waiting = new Map<Element, () => void>();
let watcher: IntersectionObserver | null = null;
function watch(element: Element, show: () => void): () => void {
  watcher ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      waiting.get(entry.target)?.();
      waiting.delete(entry.target);
      watcher?.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  waiting.set(element, show);
  watcher.observe(element);
  return () => { waiting.delete(element); watcher?.unobserve(element); };
}

/** Blocks already on the screen when the page opens stay as they are, so nothing blinks. */
const ON_SCREEN = 0.92;

interface RevealProps {
  children: ReactNode;
  as?: ElementType;
  variant?: Variant;
  /** Seconds to wait, so blocks side by side come in one after another. */
  delay?: number;
  className?: string;
}

/**
 * A block that glides in the first time it is scrolled into view. It is drawn visible, so it shows
 * without scripts and for anyone who asks for less motion; only blocks still below the screen are hidden first.
 */
export function Reveal({ children, as: Tag = "div", variant = "up", delay = 0, className }: RevealProps) {
  const element = useRef<HTMLElement>(null);
  useEffect(() => {
    const block = element.current;
    if (!block || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (block.getBoundingClientRect().top < innerHeight * ON_SCREEN) return;
    block.dataset.reveal = "hidden";
    return watch(block, () => { block.dataset.reveal = "shown"; });
  }, []);
  return (
    <Tag ref={element} data-variant={variant} data-reveal="shown" style={delay ? ({ "--lp-delay": `${delay}s` } as CSSProperties) : undefined} className={className}>
      {children}
    </Tag>
  );
}
