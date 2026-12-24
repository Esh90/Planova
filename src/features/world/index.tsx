"use client";

import { Canvas } from "@react-three/fiber";
import { AgXToneMapping } from "three";
import type { WorldProps } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import { CAMERA_FOV } from "./constants";
import { Scene } from "./scene/Scene";

/** Where the camera starts, in front of the plot and above the street. */
const START_OFFSET: [number, number, number] = [14, -16, 13];

function NoWebGl() {
  return (
    <div className="grid h-full place-items-center bg-navy-900 p-6 text-center text-sand-200">
      Your browser can&apos;t show 3D here. Your floor plan and family tests still work.
    </div>
  );
}

/** The 3D house between its neighbours. */
export function World(props: WorldProps) {
  const { width } = props.house.plot;
  const start = planToWorld([width / 2 + START_OFFSET[0], START_OFFSET[1], START_OFFSET[2]]);
  return (
    <div className="relative h-full min-h-96 w-full bg-navy-900">
      <Canvas
        shadows dpr={[1, 2]} fallback={<NoWebGl />}
        camera={{ fov: CAMERA_FOV, near: 0.05, far: 800, position: start }}
        onCreated={({ gl }) => { gl.toneMapping = AgXToneMapping; }}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
