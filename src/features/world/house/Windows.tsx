import { useMemo } from "react";
import type { House } from "@/core/contracts";
import { WALL_THICKNESS } from "@/core/geometry";
import { FRAME_DEPTH, FRAME_SIZE, SCREEN_OFFSET, SLAT_DEPTH, SLAT_SPACING, SLAT_THICKNESS, SLAT_TILT } from "../constants";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { type FramePlacement, windowFrames } from "../mesh/openingLayout";

/** Windows wider than this get a middle mullion. */
const MULLION_WIDTH = 1.2;

interface Props { house: House; materials: SurfaceMaterials }

function Frame({ frame, materials }: { frame: FramePlacement; materials: SurfaceMaterials }) {
  const { width: w, height: h } = frame;
  const bars: [number, number, number, number][] = [
    [0, h / 2 - FRAME_SIZE / 2, w, FRAME_SIZE],
    [0, -h / 2 + FRAME_SIZE / 2, w, FRAME_SIZE],
    [-w / 2 + FRAME_SIZE / 2, 0, FRAME_SIZE, h],
    [w / 2 - FRAME_SIZE / 2, 0, FRAME_SIZE, h],
    ...(w > MULLION_WIDTH ? [[0, 0, FRAME_SIZE, h] as [number, number, number, number]] : []),
  ];
  return (
    <>
      {bars.map(([x, y, bw, bh], i) => (
        <mesh key={i} position={[x, y, 0]} material={materials.frame} castShadow>
          <boxGeometry args={[bw, bh, FRAME_DEPTH]} />
        </mesh>
      ))}
    </>
  );
}

function Slats({ frame, materials }: { frame: FramePlacement; materials: SurfaceMaterials }) {
  const count = Math.floor(frame.height / SLAT_SPACING);
  const z = frame.outward * (WALL_THICKNESS / 2 + SCREEN_OFFSET);
  return (
    <group position={[0, 0, z]}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[0, -frame.height / 2 + (i + 0.5) * SLAT_SPACING, 0]} rotation={[frame.outward * SLAT_TILT, 0, 0]}
          material={materials.slats} castShadow>
          <boxGeometry args={[frame.width + FRAME_SIZE * 2, SLAT_THICKNESS, SLAT_DEPTH]} />
        </mesh>
      ))}
    </group>
  );
}

/** Frames, glass and any privacy screens for every window. */
export function Windows({ house, materials }: Props) {
  const frames = useMemo(() => windowFrames(house), [house]);
  return (
    <>
      {frames.map((frame) => (
        <group key={frame.id} position={frame.position} rotation={[0, frame.rotationY, 0]}>
          <Frame frame={frame} materials={materials} />
          <mesh material={frame.screen === "frosted" ? materials.frostedGlass : materials.glass}>
            <planeGeometry args={[frame.width - FRAME_SIZE, frame.height - FRAME_SIZE]} />
          </mesh>
          {frame.screen === "slatted" && <Slats frame={frame} materials={materials} />}
        </group>
      ))}
    </>
  );
}
