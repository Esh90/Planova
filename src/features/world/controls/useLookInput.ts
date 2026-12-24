import { useThree } from "@react-three/fiber";
import { type RefObject, useEffect } from "react";
import { WALK_KEYS, type WalkInput } from "./walkInput";

/** A finger covers less screen than a mouse for the same intent, so touch drags turn a little faster. */
const TOUCH_LOOK_SCALE = 1.8;

/**
 * Feeds keys and drag-to-look into the shared input. Press and drag with a mouse, finger or pen to
 * look around. This needs no mouse lock, which embedded browsers often refuse.
 */
export function useLookInput(inputRef: RefObject<WalkInput>): void {
  const get = useThree((state) => state.get);

  useEffect(() => {
    const canvas = get().gl.domElement;
    const input = inputRef.current;
    let dragging: number | null = null;
    let last: [number, number] = [0, 0];
    let scale = 1;

    const onKey = (down: boolean) => (event: KeyboardEvent) => {
      if (!WALK_KEYS.has(event.code)) return;
      event.preventDefault();
      if (down) input.keys.add(event.code);
      else input.keys.delete(event.code);
    };
    const keyDown = onKey(true);
    const keyUp = onKey(false);
    const onBlur = () => { input.keys.clear(); dragging = null; };

    const onPointerDown = (event: PointerEvent) => {
      dragging = event.pointerId;
      last = [event.clientX, event.clientY];
      scale = event.pointerType === "mouse" ? 1 : TOUCH_LOOK_SCALE;
      canvas.setPointerCapture?.(event.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== dragging) return;
      input.look[0] += (event.clientX - last[0]) * scale;
      input.look[1] += (event.clientY - last[1]) * scale;
      last = [event.clientX, event.clientY];
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== dragging) return;
      dragging = null;
      canvas.style.cursor = "grab";
    };

    canvas.style.cursor = "grab";
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      canvas.style.cursor = "";
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      input.keys.clear();
    };
  }, [get, inputRef]);
}
