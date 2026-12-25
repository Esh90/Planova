import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { PerspectiveCamera } from "three";
import type { TestResult } from "@/core/contracts";
import { CAMERA_FOV } from "../constants";
import { neighbourEye } from "./sightGeometry";

type Ray = NonNullable<TestResult["evidence"]["rays"]>[number];

/** How quickly the camera glides to the neighbour's window, per second. */
const GLIDE = 3;
/** A narrower view, like someone looking across the street on purpose. */
const NEIGHBOUR_FOV = 32;

/** Puts the camera at your neighbour's window, looking at what they can see of your house. */
export function NeighbourCamera({ rays }: { rays: Ray[] }) {
  const view = useMemo(() => neighbourEye(rays), [rays]);
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { camera } = get();
    if (!(camera instanceof PerspectiveCamera)) return;
    camera.fov = NEIGHBOUR_FOV;
    camera.updateProjectionMatrix();
    return () => { camera.fov = CAMERA_FOV; camera.updateProjectionMatrix(); };
  }, [get]);
  useFrame(({ camera }, delta) => {
    if (!view) return;
    camera.position.lerp(view.eye, Math.min(1, delta * GLIDE));
    camera.lookAt(view.target);
  });
  return null;
}
