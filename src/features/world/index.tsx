"use client";

import { Canvas } from "@react-three/fiber";
import { useCallback, useRef, useState } from "react";
import { NoToneMapping } from "three";
import type { WorldProps } from "@/core/contracts";
import { CAMERA_FOV } from "./constants";
import { Joystick } from "./controls/Joystick";
import { WalkHelp } from "./controls/WalkHelp";
import { overviewPosition } from "./controls/OrbitRig";
import { createWalkInput } from "./controls/walkInput";
import { SATELLITE_ATTRIBUTION, useSatellite } from "./satellite/useSatellite";
import { Scene } from "./scene/Scene";
import { QUALITY_DPR, type Quality, lowerQuality } from "./scene/quality";
import { pinnedQuality } from "./urlOptions";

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
  // The world only renders in the browser, so the address is readable on the first render.
  const [pinned] = useState(pinnedQuality);
  const [quality, setQuality] = useState<Quality>(pinned ?? "high");
  const onSlow = () => { if (!pinned) setQuality(lowerQuality); };
  const satellite = useSatellite(props.house.plot);
  // The flight from the sky plays once per world, not again on every mode change.
  const [introDone, setIntroDone] = useState(false);
  const onIntroDone = useCallback(() => setIntroDone(true), []);
  return (
    <div className="relative h-full min-h-96 w-full touch-none select-none bg-navy-900">
      <Canvas
        shadows dpr={QUALITY_DPR[quality]} fallback={<NoWebGl />}
        camera={{ fov: CAMERA_FOV, near: 0.05, far: 800, position: overviewPosition(props.house) }}
        // AgX tone mapping runs as the last post effect, so the renderer itself must not tone map.
        onCreated={({ gl }) => { gl.toneMapping = NoToneMapping; }}
      >
        <Scene {...props} walkInputRef={walkInputRef} quality={quality} onSlow={onSlow}
          satellite={satellite} introDone={introDone} onIntroDone={onIntroDone} />
      </Canvas>
      {satellite && (
        <p className="pointer-events-none absolute bottom-1 right-2 text-[11px] text-sand-50 drop-shadow">{SATELLITE_ATTRIBUTION}</p>
      )}
      {props.mode === "walk" && (
        <>
          <WalkHelp />
          <Joystick inputRef={walkInputRef} />
        </>
      )}
    </div>
  );
}
