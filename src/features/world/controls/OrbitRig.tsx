import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type ComponentRef, useEffect, useMemo, useRef } from "react";
import { Vector3 } from "three";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";

const MIN_DISTANCE = 4;
/** Far enough out to see the whole neighbourhood and the city around it on the satellite photo. */
const MAX_DISTANCE = 3000;
/** Stop just above the horizon so the camera never goes under the ground. */
const MAX_POLAR = Math.PI / 2 - 0.05;
/** The overview: in front of the plot, to the right, above the street. */
const OVERVIEW_OFFSET: [number, number, number] = [14, -16, 13];
const TARGET_HEIGHT = 1.2;
/** How quickly the camera glides to a new focus, per second. */
const GLIDE = 2.5;
const ARRIVED = 0.02;

type V3 = [number, number, number];
type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;

/** A view to glide to: where to look, and where to look from. A new key starts a new glide. */
export interface OrbitFocus { key: string; target: V3; position: V3 }

export function overviewPosition(house: House): V3 {
  return planToWorld([house.plot.width / 2 + OVERVIEW_OFFSET[0], OVERVIEW_OFFSET[1], OVERVIEW_OFFSET[2]]);
}

export function orbitTarget(house: House): V3 {
  return planToWorld([house.plot.width / 2, house.plot.depth / 2, TARGET_HEIGHT]);
}

interface Props { house: House; focus?: OrbitFocus | null }

/** Drag to turn around the house, scroll or pinch to zoom. Glides to `focus` whenever it changes. */
export function OrbitRig({ house, focus = null }: Props) {
  const camera = useThree((state) => state.camera);
  const controls = useRef<OrbitControlsImpl>(null);
  const goal = useRef<{ target: Vector3; position: Vector3 } | null>(null);
  const { width, depth } = house.plot;
  const start = useMemo(() => orbitTarget(house), [width, depth]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    camera.position.set(...overviewPosition(house));
    // Only on entering orbit mode; a plan change must not move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  const focusKey = focus?.key ?? "overview";
  useEffect(() => {
    goal.current = focus
      ? { target: new Vector3(...focus.target), position: new Vector3(...focus.position) }
      : { target: new Vector3(...orbitTarget(house)), position: new Vector3(...overviewPosition(house)) };
    // A new focus key starts a glide; the same focus re-rendering must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  useFrame(({ camera: view }, delta) => {
    const aim = goal.current;
    if (!aim || !controls.current) return;
    const t = Math.min(1, delta * GLIDE);
    view.position.lerp(aim.position, t);
    controls.current.target.lerp(aim.target, t);
    controls.current.update();
    if (view.position.distanceTo(aim.position) < ARRIVED) goal.current = null;
  });

  return (
    <OrbitControls ref={controls} makeDefault target={start} enableDamping minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE} maxPolarAngle={MAX_POLAR} onStart={() => { goal.current = null; }} />
  );
}
