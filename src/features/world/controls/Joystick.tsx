"use client";

import { type PointerEvent, type RefObject, useRef, useState } from "react";
import type { WalkInput } from "./walkInput";

/** Base radius in CSS pixels. The knob travels this far from the centre. */
const RADIUS = 48;

/** A thumb joystick for phones and tablets. Writes into the shared walk input. */
export function Joystick({ inputRef }: { inputRef: RefObject<WalkInput> }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !base.current) return;
    const box = base.current.getBoundingClientRect();
    let dx = event.clientX - (box.left + box.width / 2);
    let dy = event.clientY - (box.top + box.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > RADIUS) [dx, dy] = [(dx / length) * RADIUS, (dy / length) * RADIUS];
    setKnob([dx, dy]);
    inputRef.current.stick = [dx / RADIUS, -dy / RADIUS];
  };
  const stop = () => {
    setKnob([0, 0]);
    inputRef.current.stick = [0, 0];
  };

  return (
    <div
      ref={base} role="presentation" aria-hidden
      className="absolute bottom-6 left-6 hidden size-28 touch-none rounded-full border-2 border-sand-300 bg-navy-900/40 pointer-coarse:block"
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move(event); }}
      onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
    >
      <div
        className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sand-200"
        style={{ marginLeft: knob[0], marginTop: knob[1] }}
      />
    </div>
  );
}
