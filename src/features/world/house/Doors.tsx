import { useMemo } from "react";
import type { House } from "@/core/contracts";
import { WALL_THICKNESS } from "@/core/geometry";
import { FRAME_SIZE, GATE_PILLAR } from "../constants";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { GATE_PILLAR_HEIGHT, doorFrames, doorLeaves, gatePillars } from "../mesh/openingLayout";

interface Props { house: House; materials: SurfaceMaterials }

/** Casing depth: slightly proud of both wall faces. */
const CASING_DEPTH = WALL_THICKNESS + 0.02;

/** Door casings, open door leaves and the street gate pillars. */
export function Doors({ house, materials }: Props) {
  const frames = useMemo(() => doorFrames(house), [house]);
  const leaves = useMemo(() => doorLeaves(house), [house]);
  const pillars = useMemo(() => gatePillars(house), [house]);
  return (
    <>
      {frames.map((frame) => (
        <group key={frame.id} position={frame.position} rotation={[0, frame.rotationY, 0]}>
          <mesh position={[0, frame.height / 2 - FRAME_SIZE / 2, 0]} material={materials.accent}>
            <boxGeometry args={[frame.width + FRAME_SIZE * 2, FRAME_SIZE, CASING_DEPTH]} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (frame.width / 2 + FRAME_SIZE / 2), 0, 0]} material={materials.accent}>
              <boxGeometry args={[FRAME_SIZE, frame.height, CASING_DEPTH]} />
            </mesh>
          ))}
        </group>
      ))}
      {leaves.map((leaf) => (
        <mesh key={leaf.id} position={leaf.position} rotation={[0, leaf.rotationY, 0]} material={materials.accent} castShadow>
          <boxGeometry args={leaf.size} />
        </mesh>
      ))}
      {pillars.map((position, i) => (
        <mesh key={i} position={position} material={materials.boundary} castShadow receiveShadow>
          <boxGeometry args={[GATE_PILLAR, GATE_PILLAR_HEIGHT, GATE_PILLAR]} />
        </mesh>
      ))}
    </>
  );
}
