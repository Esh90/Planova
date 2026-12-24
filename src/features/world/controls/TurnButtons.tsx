"use client";

import type { PointerEvent, RefObject } from "react";
import type { WalkInput } from "./walkInput";

const ROUND = "grid size-11 touch-none select-none place-items-center rounded-full bg-navy-500 text-xl font-semibold text-white shadow-lg hover:bg-navy-700";

/** On-screen turning, for anyone without a keyboard or who finds dragging awkward. */
export function TurnButtons({ inputRef }: { inputRef: RefObject<WalkInput> }) {
  // Each turn button says its own direction, so one pair of handlers serves both.
  const press = (event: PointerEvent<HTMLButtonElement>) => { inputRef.current.turnHeld = Number(event.currentTarget.dataset.turn); };
  const release = () => { inputRef.current.turnHeld = 0; };
  const turnAround = () => { inputRef.current.pendingTurn += Math.PI; };
  const holdProps = { onPointerDown: press, onPointerUp: release, onPointerLeave: release, onPointerCancel: release };
  return (
    <div className="absolute bottom-6 right-6 flex items-center gap-2">
      <button type="button" data-turn={1} aria-label="Turn left (hold)" title="Turn left (hold, or press ← or Q)" className={ROUND} {...holdProps}>↺</button>
      <button type="button" title="Turn around" onClick={turnAround}
        className="h-11 touch-none select-none rounded-full bg-navy-500 px-4 text-sm font-semibold text-white shadow-lg hover:bg-navy-700">
        Turn around
      </button>
      <button type="button" data-turn={-1} aria-label="Turn right (hold)" title="Turn right (hold, or press → or E)" className={ROUND} {...holdProps}>↻</button>
    </div>
  );
}
