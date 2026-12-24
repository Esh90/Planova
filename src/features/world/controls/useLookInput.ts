import { useThree } from "@react-three/fiber";
import { type RefObject, useEffect } from "react";
import { WALK_KEYS, type WalkInput } from "./walkInput";

/** A finger drag turns the view faster per pixel than a locked mouse. */
const TOUCH_LOOK_SCALE = 1.8;

/**
 * Feeds keys, pointer-lock mouse movement and drag-to-look into the shared input.
 * A click locks the mouse on desktop; touch and pens drag to look instead.
 */
export function useLookInput(inputRef: RefObject<WalkInput>): void {
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    const input = inputRef.current;
    let dragging: number | null = null;
    let last: [number, number] = [0, 0];
    const locked = () => document.pointerLockElement === canvas;

    const onKey = (down: boolean) => (event: KeyboardEvent) => {
      if (!WALK_KEYS.has(event.code)) return;
      event.preventDefault();
      if (down) input.keys.add(event.code);
      else input.keys.delete(event.code);
    };
    const keyDown = onKey(true);
    const keyUp = onKey(false);
    const onBlur = () => input.keys.clear();

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        if (!locked()) canvas.requestPointerLock?.()?.catch?.(() => undefined);
        return;
      }
      dragging = event.pointerId;
      last = [event.clientX, event.clientY];
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && locked()) {
        input.look[0] += event.movementX;
        input.look[1] += event.movementY;
      } else if (event.pointerId === dragging) {
        input.look[0] += (event.clientX - last[0]) * TOUCH_LOOK_SCALE;
        input.look[1] += (event.clientY - last[1]) * TOUCH_LOOK_SCALE;
        last = [event.clientX, event.clientY];
      }
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId === dragging) dragging = null;
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      if (locked()) document.exitPointerLock();
      input.keys.clear();
    };
  }, [canvas, inputRef]);
}
