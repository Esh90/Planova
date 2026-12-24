"use client";

import { Canvas } from "@react-three/fiber";
import { useRef } from "react";
import { AgXToneMapping } from "three";
import type { WorldProps } from "@/core/contracts";
import { CAMERA_FOV } from "./constants";
import { Joystick } from "./controls/Joystick";
import { WalkHelp } from "./controls/WalkHelp";
import { overviewPosition } from "./controls/OrbitRig";
import { createWalkInput } from "./controls/walkInput";
import { Scene } from "./scene/Scene";

function NoWebGl() {
  return (
    <div className="grid h-full place-items-center bg-navy-900 p-6 text-center text-sand-200">
      Your browser can&apos;t show 3D here. Your floor plan and family tests still work.
    </div>
  );
}

/** The 3D house between its neighbours. */
export function World(props: WorldProps) {
  const walkInputRef = useRef(createWalkInput());
  return (
    <div className="relative h-full min-h-96 w-full touch-none select-none bg-navy-900">
      <Canvas
        shadows dpr={[1, 2]} fallback={<NoWebGl />}
        camera={{ fov: CAMERA_FOV, near: 0.05, far: 800, position: overviewPosition(props.house) }}
        onCreated={({ gl }) => { gl.toneMapping = AgXToneMapping; }}
      >
        <Scene {...props} walkInputRef={walkInputRef} />
      </Canvas>
      {props.mode === "walk" && (
        <>
          <WalkHelp />
          <Joystick inputRef={walkInputRef} />
        </>
      )}
    </div>
  );
}
