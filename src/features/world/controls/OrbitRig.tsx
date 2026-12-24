import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";

const MIN_DISTANCE = 4;
const MAX_DISTANCE = 90;
/** Stop just above the horizon so the camera never goes under the ground. */
const MAX_POLAR = Math.PI / 2 - 0.05;
/** The overview: in front of the plot, to the right, above the street. */
const OVERVIEW_OFFSET: [number, number, number] = [14, -16, 13];
const TARGET_HEIGHT = 1.2;

export function overviewPosition(house: House) {
  return planToWorld([house.plot.width / 2 + OVERVIEW_OFFSET[0], OVERVIEW_OFFSET[1], OVERVIEW_OFFSET[2]]);
}

export function orbitTarget(house: House) {
  return planToWorld([house.plot.width / 2, house.plot.depth / 2, TARGET_HEIGHT]);
}

/** Drag to turn around the house, scroll or pinch to zoom. Starts from the overview. */
export function OrbitRig({ house, resetOnMount = true }: { house: House; resetOnMount?: boolean }) {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    if (resetOnMount) camera.position.set(...overviewPosition(house));
    // Only on entering orbit mode; a plan change must not move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, resetOnMount]);
  return (
    <OrbitControls makeDefault target={orbitTarget(house)} enableDamping minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE} maxPolarAngle={MAX_POLAR} />
  );
}
