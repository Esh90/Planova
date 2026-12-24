"use client";

import { Canvas } from "@react-three/fiber";
import { useCallback, useMemo, useRef, useState } from "react";
import { NoToneMapping } from "three";
import type { TestId, WorldProps } from "@/core/contracts";
import { CAMERA_FOV } from "./constants";
import { Joystick } from "./controls/Joystick";
import { TurnButtons } from "./controls/TurnButtons";
import { AvatarHelp, WalkHelp } from "./controls/WalkHelp";
import { NeighbourViewButton } from "./evidence/NeighbourViewButton";
import { overviewPosition } from "./controls/OrbitRig";
import { createWalkInput } from "./controls/walkInput";
import { SATELLITE_ATTRIBUTION, useSatellite } from "./satellite/useSatellite";
import { DaylightPanel } from "./daylight/DaylightPanel";
import { useDaylight } from "./daylight/useDaylight";
import { BuildBanner } from "./build/BuildBanner";
import type { BuildStage } from "./build/buildStages";
import { Scene } from "./scene/Scene";
import { StudioBar, type StudioTool } from "./studio/StudioBar";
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
  const daylight = useDaylight(props.house.plot);
  // The flight from the sky plays once per world, not again on every mode change.
  const [introDone, setIntroDone] = useState(false);
  const onIntroDone = useCallback(() => setIntroDone(true), []);
  // The view stays while the same test is shown, so a fix can be watched from the window; another test resets it.
  const [viewedTest, setViewedTest] = useState<TestId | null>(null);
  const canViewNeighbour = props.activeTest?.testId === "neighbourView" && Boolean(props.activeTest.evidence.rays?.length);
  const viewingNeighbour = canViewNeighbour && viewedTest === props.activeTest?.testId;
  // The build time-lapse: off, or playing with the step it is on.
  const [building, setBuilding] = useState<{ stage: BuildStage | null; step: number; steps: number } | null>(null);
  const onBuildStage = useCallback((stage: BuildStage | null, step: number, steps: number) => {
    setBuilding(stage ? { stage, step, steps } : null);
  }, []);
  const build = useMemo(() => (building ? { onStage: onBuildStage, furnished: Boolean(building.stage?.furnished) } : null), [building, onBuildStage]);
  const orbiting = props.mode === "orbit" && !viewingNeighbour && introDone;
  const tools: StudioTool[] = orbiting ? [
    { id: "build", label: building ? "Stop" : "Watch it built", icon: "🏗", active: Boolean(building), onClick: () => setBuilding(building ? null : { stage: null, step: 0, steps: 0 }) },
  ] : [];
  return (
    <div className="relative h-full min-h-96 w-full touch-none select-none bg-navy-900">
      <Canvas
        shadows dpr={QUALITY_DPR[quality]} fallback={<NoWebGl />}
        camera={{ fov: CAMERA_FOV, near: 0.05, far: 800, position: overviewPosition(props.house) }}
        // Tone mapping runs as a post effect, so the renderer itself must not tone map.
        onCreated={({ gl }) => { gl.toneMapping = NoToneMapping; gl.localClippingEnabled = true; }}
      >
        <Scene {...props} walkInputRef={walkInputRef} quality={quality} onSlow={onSlow}
          light={daylight.light} build={build} satellite={satellite} introDone={introDone} onIntroDone={onIntroDone} viewingNeighbour={viewingNeighbour} />
      </Canvas>
      {satellite && (
        <p className="pointer-events-none absolute bottom-1 right-2 text-[11px] text-sand-50 drop-shadow">{SATELLITE_ATTRIBUTION}</p>
      )}
      {!viewingNeighbour && (
        <DaylightPanel settings={daylight.settings} onChange={daylight.setSettings} isNight={daylight.light.day < 0.5} />
      )}
      {canViewNeighbour && (
        <NeighbourViewButton viewing={viewingNeighbour} onToggle={() => setViewedTest(viewingNeighbour ? null : "neighbourView")} />
      )}
      {building?.stage && <BuildBanner stage={building.stage} step={building.step} steps={building.steps} />}
      <StudioBar tools={tools} />
      {props.mode === "avatar" && !viewingNeighbour && <AvatarHelp />}
      {props.mode === "walk" && !viewingNeighbour && (
        <>
          <WalkHelp />
          <Joystick inputRef={walkInputRef} />
          <TurnButtons inputRef={walkInputRef} />
        </>
      )}
    </div>
  );
}
