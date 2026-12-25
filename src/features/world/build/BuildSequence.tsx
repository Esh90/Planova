import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Plane, Vector3 } from "three";
import type { House } from "@/core/contracts";
import type { SurfaceMaterials } from "../materials/createMaterials";
import type { Surface } from "../materials/surfaces";
import { type BuildStage, buildAt, buildStages } from "./buildStages";

/** The surroundings and planting are already there when building starts; only the house goes up. */
const STANDING: ReadonlySet<Surface> = new Set(["ground", "street", "kerb", "neighbour", "neighbourRoof", "leaves", "bark", "planting"]);

interface Props {
  house: House;
  materials: SurfaceMaterials;
  /** Called as each step starts, and with null when the house is finished. */
  onStage: (stage: BuildStage | null, step: number, steps: number) => void;
}

/** Builds the house up from the ground, step by step, by raising a cut through its materials. */
export function BuildSequence({ house, materials, onStage }: Props) {
  const stages = useMemo(() => buildStages(house), [house]);
  const planeRef = useRef(new Plane(new Vector3(0, -1, 0), 0));
  const clock = useRef({ seconds: 0, index: -1 });
  const stageRef = useRef(onStage);
  useEffect(() => { stageRef.current = onStage; }, [onStage]);

  useEffect(() => {
    const cut = (Object.keys(materials) as Surface[]).filter((surface) => !STANDING.has(surface)).map((surface) => materials[surface]);
    const plane = planeRef.current;
    cut.forEach((material) => { material.clippingPlanes = [plane]; material.needsUpdate = true; });
    return () => cut.forEach((material) => { material.clippingPlanes = null; material.needsUpdate = true; });
  }, [materials]);

  useFrame((_, delta) => {
    const state = clock.current;
    state.seconds += delta;
    const { height, index } = buildAt(stages, state.seconds);
    // Keeps everything below the plane; a tiny negative height hides the house entirely at the start.
    planeRef.current.constant = Number.isFinite(height) ? Math.max(height, -0.01) : 1e6;
    if (index !== state.index) {
      state.index = index;
      stageRef.current(stages[index] ?? null, index + 1, stages.length);
    }
  });
  return null;
}
