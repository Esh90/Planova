"use client";

import type { PointerEvent, RefObject } from "react";
import type { WalkInput } from "./walkInput";
import { classNames } from "@/ui";
import { Icon } from "../ui/Icon";
import { ABOVE_VIEW_SWITCH, PILL_BUTTON as PILL, ROUND_BUTTON as ROUND } from "../ui/look";


/** On-screen turning and looking up or down, for anyone without a keyboard or who finds dragging awkward. */
export function TurnButtons({ inputRef }: { inputRef: RefObject<WalkInput> }) {
  // Each hold button says what it does in data attributes, so one pair of handlers serves them all.
  const press = (event: PointerEvent<HTMLButtonElement>) => {
    inputRef.current.turnHeld = Number(event.currentTarget.dataset.turn ?? 0);
    inputRef.current.tiltHeld = Number(event.currentTarget.dataset.tilt ?? 0);
  };
  const release = () => {
    inputRef.current.turnHeld = 0;
    inputRef.current.tiltHeld = 0;
  };
  const turnAround = () => { inputRef.current.pendingTurn += Math.PI; };
  const level = () => { inputRef.current.levelRequested = true; };
  const hold = { onPointerDown: press, onPointerUp: release, onPointerLeave: release, onPointerCancel: release };
  return (
    <div className={classNames("absolute right-3 flex flex-col items-end gap-2 lg:right-6", ABOVE_VIEW_SWITCH)}>
      <div className="flex items-center gap-2">
        <button type="button" data-tilt={1} aria-label="Look up (hold)" title="Look up (hold, scroll up, or press R)" className={ROUND} {...hold}><Icon name="up" className="size-5" /></button>
        <button type="button" title="Look straight ahead" onClick={level} className={PILL}>Straight ahead</button>
        <button type="button" data-tilt={-1} aria-label="Look down (hold)" title="Look down (hold, scroll down, or press F)" className={ROUND} {...hold}><Icon name="down" className="size-5" /></button>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" data-turn={1} aria-label="Turn left (hold)" title="Turn left (hold, or press ← or Q)" className={ROUND} {...hold}><Icon name="turnLeft" className="size-5" /></button>
        <button type="button" title="Turn around" onClick={turnAround} className={PILL}>Turn around</button>
        <button type="button" data-turn={-1} aria-label="Turn right (hold)" title="Turn right (hold, or press → or E)" className={ROUND} {...hold}><Icon name="turnRight" className="size-5" /></button>
      </div>
    </div>
  );
}
