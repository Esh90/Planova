import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";

/** The tour: one slow circle round the house, coming down from high to eye level, in this many seconds. */
export const TOUR_SECONDS = 14;
/**
 * Distance and heights as multiples of the plot's larger side: far and high enough to clear
 * three-storey neighbours on a sample-sized plot, ending a little above roof level.
 */
const RADIUS = 1.6;
const HIGH = 1.5;
const LOW = 0.85;
/** The camera looks at a point this high above the ground, about the middle of the facade. */
const LOOK_HEIGHT = 2.2;

/** Flies the camera once round the house for a tour video, then says it is done. */
export function CinematicTour({ house, onDone }: { house: House; onDone: () => void }) {
  const get = useThree((state) => state.get);
  const clock = useRef(0);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  useEffect(() => { clock.current = 0; }, [house]);

  useFrame((_, delta) => {
    clock.current += delta;
    const t = Math.min(1, clock.current / TOUR_SECONDS);
    const eased = t * t * (3 - 2 * t);
    const { width, depth } = house.plot;
    const size = Math.max(width, depth);
    // Start in front of the house, on the street side, and go round once.
    const angle = -Math.PI / 2 + eased * Math.PI * 2;
    const [cx, cy] = [width / 2, depth / 2];
    const height = size * (HIGH + (LOW - HIGH) * eased);
    const { camera } = get();
    camera.position.set(...planToWorld([cx + Math.cos(angle) * size * RADIUS, cy + Math.sin(angle) * size * RADIUS, height]));
    camera.lookAt(...planToWorld([cx, cy, LOOK_HEIGHT]));
    if (t >= 1) doneRef.current();
  });
  return null;
}
