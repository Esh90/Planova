import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import { Vector3 } from "three";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import { orbitTarget, overviewPosition } from "../controls/OrbitRig";

/** Seconds for the camera to come down from the sky. */
const FLY_SECONDS = 3.6;
/** Where in the flight the house starts rising, and how long it takes, as fractions of the flight. */
const RISE_START = 0.5;
const RISE_LENGTH = 0.45;
/** The flight starts high above the plot, a little towards the street so the view isn't straight down. */
const SKY_HEIGHT = 240;
const SKY_STREET_OFFSET = -30;

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** Overshoots slightly and settles, so the house lands with a little life. */
const settle = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/**
 * Flies the camera from a satellite-style view down to the overview, and writes how far the house
 * has risen (0 to 1) into `riseRef`. Calls `onDone` once at the end; any click or touch skips ahead.
 */
export function useIntro(house: House, riseRef: RefObject<number>, onDone: () => void): void {
  const canvas = useThree((state) => state.gl.domElement);
  const elapsed = useRef(0);
  const finished = useRef(false);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);

  const path = useRef<{ from: Vector3; to: Vector3; target: Vector3 } | null>(null);
  useEffect(() => {
    const { width, depth } = house.plot;
    path.current = {
      from: new Vector3(...planToWorld([width / 2, depth / 2 + SKY_STREET_OFFSET, SKY_HEIGHT])),
      to: new Vector3(...overviewPosition(house)),
      target: new Vector3(...orbitTarget(house)),
    };
    // The flight path is fixed when the intro starts; later plan changes must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const skip = () => { elapsed.current = FLY_SECONDS; };
    canvas.addEventListener("pointerdown", skip);
    return () => canvas.removeEventListener("pointerdown", skip);
  }, [canvas]);

  useFrame(({ camera }, delta) => {
    if (finished.current || !path.current) return;
    elapsed.current = Math.min(FLY_SECONDS, elapsed.current + delta);
    const t = elapsed.current / FLY_SECONDS;
    const { from, to, target } = path.current;
    camera.position.lerpVectors(from, to, smoother(t));
    camera.lookAt(target);
    const r = Math.min(1, Math.max(0, (t - RISE_START) / RISE_LENGTH));
    riseRef.current = r === 0 ? 0 : settle(r);
    if (t >= 1) {
      finished.current = true;
      riseRef.current = 1;
      doneRef.current();
    }
  });
}
