"use client";

import { useEffect, useRef, useState } from "react";
import { classNames } from "@/ui";

const clamp = (share: number) => Math.min(1, Math.max(0, share));

/** The words light up while the text moves between these two heights of the screen. */
const STARTS_AT = 0.85, ENDS_AT = 0.4;

/** A paragraph that lights up word by word as it is scrolled into view. */
export function LitText({ children, className }: { children: string; className?: string }) {
  const words = children.split(" ");
  const text = useRef<HTMLParagraphElement>(null);
  const [lit, setLit] = useState(0);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      if (!text.current) return;
      const { top, bottom } = text.current.getBoundingClientRect();
      const from = innerHeight * STARTS_AT, until = innerHeight * ENDS_AT - (bottom - top);
      setLit(Math.round(clamp((from - top) / (from - until)) * words.length));
    };
    const request = () => { frame ||= requestAnimationFrame(read); };
    request();
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", request); removeEventListener("resize", request); };
  }, [words.length]);

  return (
    <p ref={text} className={className}>
      {words.map((word, index) => (
        <span key={index} className={classNames("transition-colors duration-300 motion-reduce:text-navy-950", index < lit ? "text-navy-950" : "text-navy-300")}>{word} </span>
      ))}
    </p>
  );
}
