import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import { Vector3 } from "three";
import type { WalkerState } from "./Avatar";

/** The camera hangs behind and above the walker, looking down past the cut walls. */
const BEHIND = 3.4;
const ABOVE = 4.2;
const LOOK_HEIGHT = 1.0;
/** When the walker stops, the camera rises and backs off to show the rooms they walked through. */
const PAUSED_BEHIND = -2;
const PAUSED_ABOVE = 9;
/** How quickly the camera catches up, per second. Slow enough to feel steady. */
const FOLLOW = 2.5;
/** How the viewer can adjust the view: turn round the walker, raise or lower, and zoom. */
const ORBIT = { turnPerPixel: 0.006, liftPerPixel: 0.02, minLift: -3.5, maxLift: 6, zoomPerScroll: 0.001, minZoom: 0.45, maxZoom: 2.5 };

const UP = new Vector3(0, 1, 0);

/**
 * Keeps the camera following the walker smoothly. Drag to circle round them, drag up or down to look
 * from lower or higher, scroll to zoom, and double-click to put the view back.
 */
export function useFollowCamera(walkerRef: RefObject<WalkerState | null>): void {
  const look = useRef(new Vector3());
  const view = useRef({ turn: 0, lift: 0, zoom: 1 });
  const get = useThree((state) => state.get);

  useEffect(() => {
    const canvas = get().gl.domElement;
    let last: [number, number] | null = null;
    const down = (event: PointerEvent) => { last = [event.clientX, event.clientY]; };
    const move = (event: PointerEvent) => {
      if (!last) return;
      const v = view.current;
      // The view goes where you drag: drag left to swing left, drag down to look down from higher up.
      v.turn += (event.clientX - last[0]) * ORBIT.turnPerPixel;
      v.lift = Math.min(ORBIT.maxLift, Math.max(ORBIT.minLift, v.lift + (event.clientY - last[1]) * ORBIT.liftPerPixel));
      last = [event.clientX, event.clientY];
    };
    const up = () => { last = null; };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const v = view.current;
      v.zoom = Math.min(ORBIT.maxZoom, Math.max(ORBIT.minZoom, v.zoom * (1 + event.deltaY * ORBIT.zoomPerScroll)));
    };
    const reset = () => { view.current = { turn: 0, lift: 0, zoom: 1 }; };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("dblclick", reset);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("dblclick", reset);
    };
  }, [get]);

  useFrame(({ camera }, delta) => {
    const walker = walkerRef.current;
    if (!walker) return;
    const { turn, lift, zoom } = view.current;
    const t = Math.min(1, delta * FOLLOW);
    const [behind, above] = walker.walking ? [BEHIND, ABOVE] : [PAUSED_BEHIND, PAUSED_ABOVE];
    const back = walker.facing.clone().multiplyScalar(-behind).applyAxisAngle(UP, turn);
    const offset = back.add(new Vector3(0, Math.max(0.6, above + lift), 0)).multiplyScalar(zoom);
    camera.position.lerp(walker.position.clone().add(offset), t);
    look.current.lerp(walker.position.clone().add(new Vector3(0, LOOK_HEIGHT, 0)), Math.min(1, t * 2));
    camera.lookAt(look.current);
  });
}
