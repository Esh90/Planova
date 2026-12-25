"use client";

import type { PointerEvent, RefObject } from "react";
import type { WalkInput } from "./walkInput";
import { classNames } from "@/ui";
import { Icon } from "../ui/Icon";
import { ABOVE_VIEW_SWITCH, BAR, BAR_ITEM } from "../ui/look";

/** One slim bar above the view switch, like it, rather than a cluster of big buttons over the view. */
const BUTTON = classNames(BAR_ITEM, "touch-none select-none text-navy-500 hover:bg-white hover:text-navy-900");
const DIVIDER = <span aria-hidden className="mx-0.5 w-px self-stretch bg-navy-100" />;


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
    <div role="group" aria-label="Turn and look" className={classNames("absolute flex items-center gap-0.5 max-lg:right-3 max-lg:max-w-56 max-lg:flex-wrap max-lg:justify-end lg:left-1/2 lg:-translate-x-1/2", BAR, ABOVE_VIEW_SWITCH)}>
      <button type="button" data-turn={1} aria-label="Turn left (hold)" title="Turn left (hold, or press ← or Q)" className={BUTTON} {...hold}><Icon name="turnLeft" className="size-4.5" /></button>
      <button type="button" title="Turn around" onClick={turnAround} className={BUTTON}>Turn around</button>
      <button type="button" data-turn={-1} aria-label="Turn right (hold)" title="Turn right (hold, or press → or E)" className={BUTTON} {...hold}><Icon name="turnRight" className="size-4.5" /></button>
      {DIVIDER}
      <button type="button" data-tilt={1} aria-label="Look up (hold)" title="Look up (hold, scroll up, or press R)" className={BUTTON} {...hold}><Icon name="up" className="size-4.5" /></button>
      <button type="button" title="Look straight ahead" onClick={level} className={BUTTON}>Straight ahead</button>
      <button type="button" data-tilt={-1} aria-label="Look down (hold)" title="Look down (hold, scroll down, or press F)" className={BUTTON} {...hold}><Icon name="down" className="size-4.5" /></button>
    </div>
  );
}
