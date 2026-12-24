import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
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

/** Keeps the camera following the walker smoothly. */
export function useFollowCamera(walkerRef: RefObject<WalkerState | null>): void {
  const look = useRef(new Vector3());
  useFrame(({ camera }, delta) => {
    const walker = walkerRef.current;
    if (!walker) return;
    const t = Math.min(1, delta * FOLLOW);
    const [behind, above] = walker.walking ? [BEHIND, ABOVE] : [PAUSED_BEHIND, PAUSED_ABOVE];
    const desired = walker.position.clone().addScaledVector(walker.facing, -behind).add(new Vector3(0, above, 0));
    camera.position.lerp(desired, t);
    look.current.lerp(walker.position.clone().add(new Vector3(0, LOOK_HEIGHT, 0)), Math.min(1, t * 2));
    camera.lookAt(look.current);
  });
}
