import { useThree } from "@react-three/fiber";
import { type RefObject, useEffect } from "react";
import { WALK_KEYS, type WalkInput } from "./walkInput";

/** A finger covers less screen than a mouse for the same intent, so touch drags turn a little faster. */
const TOUCH_LOOK_SCALE = 1.8;
/** A press that moves less than this, in pixels, and lifts quickly, is a click rather than a drag. */
const CLICK = { travel: 6, milliseconds: 400 };
/** How far one click turns or tilts the view, in radians. */
const CLICK_TURN = Math.PI / 6;
const CLICK_TILT = 0.3;
/** Radians of tilt per pixel of mouse-wheel scroll. */
const WHEEL_TILT = 0.0009;

/**
 * What a click does, by where it lands: the left or right third turns that way, the top or bottom
 * of the middle looks up or down.
 */
function clickTo(input: WalkInput, canvas: HTMLElement, x: number, y: number): void {
  const box = canvas.getBoundingClientRect();
  const [u, v] = [(x - box.left) / box.width, (y - box.top) / box.height];
  if (u < 1 / 3) input.pendingTurn += CLICK_TURN;
  else if (u > 2 / 3) input.pendingTurn -= CLICK_TURN;
  else if (v < 1 / 3) input.pendingTilt += CLICK_TILT;
  else if (v > 2 / 3) input.pendingTilt -= CLICK_TILT;
}

/**
 * Feeds keys, drags, clicks and the mouse wheel into the shared input. Drag with a mouse, finger or pen
 * to look where you drag; click a side to turn, the top or bottom to look up or down; scroll to tilt.
 * This needs no mouse lock, which embedded browsers often refuse.
 */
export function useLookInput(inputRef: RefObject<WalkInput>): void {
  const get = useThree((state) => state.get);

  useEffect(() => {
    const canvas = get().gl.domElement;
    const input = inputRef.current;
    let dragging: number | null = null;
    let last: [number, number] = [0, 0];
    let scale = 1;
    let start = { x: 0, y: 0, time: 0, travel: 0 };

    const onKey = (down: boolean) => (event: KeyboardEvent) => {
      if (!WALK_KEYS.has(event.code)) return;
      event.preventDefault();
      if (down) input.keys.add(event.code);
      else input.keys.delete(event.code);
    };
    const keyDown = onKey(true);
    const keyUp = onKey(false);
    const onBlur = () => { input.keys.clear(); dragging = null; };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      input.pendingTilt -= event.deltaY * WHEEL_TILT;
    };

    const onPointerDown = (event: PointerEvent) => {
      dragging = event.pointerId;
      last = [event.clientX, event.clientY];
      start = { x: event.clientX, y: event.clientY, time: event.timeStamp, travel: 0 };
      scale = event.pointerType === "mouse" ? 1 : TOUCH_LOOK_SCALE;
      canvas.style.cursor = "grabbing";
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== dragging) return;
      input.look[0] += (event.clientX - last[0]) * scale;
      input.look[1] += (event.clientY - last[1]) * scale;
      start.travel += Math.hypot(event.clientX - last[0], event.clientY - last[1]);
      last = [event.clientX, event.clientY];
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== dragging) return;
      dragging = null;
      if (start.travel < CLICK.travel && event.timeStamp - start.time < CLICK.milliseconds) clickTo(input, canvas, start.x, start.y);
      canvas.style.cursor = "grab";
    };

    canvas.style.cursor = "grab";
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      canvas.style.cursor = "";
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      input.keys.clear();
    };
  }, [get, inputRef]);
}
