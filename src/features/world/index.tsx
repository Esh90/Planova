"use client";

import { Canvas } from "@react-three/fiber";
import { useCallback, useRef, useState } from "react";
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
import { useDaylight } from "./daylight/useDaylight";
import { Scene } from "./scene/Scene";
import { StudioBar } from "./studio/StudioBar";
import { useStudio } from "./studio/useStudio";
import { QUALITY_DPR, type Quality, lowerQuality } from "./scene/quality";
import { pinnedQuality } from "./urlOptions";

/** A day at home starts before the family wakes. */
const FAMILY_DAY_START = 6;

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
  const { satellite, pending: satellitePending } = useSatellite(props.house.plot);
  const daylight = useDaylight(props.house.plot);
  // The flight from the sky plays once per world, not again on every mode change.
  const [introDone, setIntroDone] = useState(false);
  const onIntroDone = useCallback(() => setIntroDone(true), []);
  // The first frames are slow while the graphics card prepares the scene; a smooth veil covers them.
  const [warm, setWarm] = useState(false);
  const onWarm = useCallback(() => setWarm(true), []);
  const veiled = satellitePending || !warm;
  // The view stays while the same test is shown, so a fix can be watched from the window; another test resets it.
  const [viewedTest, setViewedTest] = useState<TestId | null>(null);
  const canViewNeighbour = props.activeTest?.testId === "neighbourView" && Boolean(props.activeTest.evidence.rays?.length);
  const viewingNeighbour = canViewNeighbour && viewedTest === props.activeTest?.testId;
  // A day at home plays the clock from early morning, so the family's day unfolds by itself.
  const startDay = () => daylight.setSettings({ ...daylight.settings, hour: FAMILY_DAY_START, playing: true });
  const containerRef = useRef<HTMLDivElement>(null);
  const studio = useStudio(props, introDone && !viewingNeighbour, {
    onFamilyStart: startDay, date: daylight.date,
    daylight: { settings: daylight.settings, setSettings: daylight.setSettings, isNight: daylight.light.day < 0.5 },
    getCanvas: () => containerRef.current?.querySelector("canvas") ?? null,
  });
  return (
    <div ref={containerRef} className="relative h-full min-h-96 w-full touch-none select-none bg-navy-900">
      <Canvas
        shadows dpr={QUALITY_DPR[quality]} fallback={<NoWebGl />}
        // A logarithmic depth buffer keeps near walls and kilometres of ground apart without flicker.
        camera={{ fov: CAMERA_FOV, near: 0.05, far: 20000, position: overviewPosition(props.house) }}
        gl={{ logarithmicDepthBuffer: true }}
        // Tone mapping runs as a post effect, so the renderer itself must not tone map.
        onCreated={({ gl }) => { gl.toneMapping = NoToneMapping; gl.localClippingEnabled = true; }}
      >
        <Scene {...props} house={studio.house} activeTest={studio.showTest ? props.activeTest : null} viewTest={props.activeTest} familyHour={studio.family ? daylight.settings.hour : null} sunMap={studio.sun} photo={studio.photo} onTourDone={studio.onTourDone} walkInputRef={walkInputRef} quality={quality} onSlow={onSlow}
          light={daylight.light} build={studio.build} measuring={studio.measuring} satellite={satellite} introDone={introDone} onIntroDone={onIntroDone} warm={warm} onWarm={onWarm} viewingNeighbour={viewingNeighbour} />
      </Canvas>
      {/* A real plot opens on its own street: until its pictures arrive, nothing fake is shown. */}
      {/* Animated by the browser itself, so it stays smooth while the page is busy preparing the scene. */}
      <div role="status" aria-hidden={!veiled} className={`absolute inset-0 z-10 grid place-items-center bg-navy-900 text-sand-100 transition-opacity duration-700 ease-out motion-reduce:transition-none ${veiled ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <span className="flex flex-col items-center gap-4 text-sm">
          <span aria-hidden className="size-9 animate-spin rounded-full border-2 border-navy-500 border-t-plot" />
          {satellitePending ? "Loading your street from the satellite…" : "Building your house…"}
        </span>
      </div>
      {satellite && (
        <p className="pointer-events-none absolute bottom-1 right-2 text-[11px] text-sand-50 drop-shadow">{SATELLITE_ATTRIBUTION}</p>
      )}
      {canViewNeighbour && (
        <NeighbourViewButton viewing={viewingNeighbour} onToggle={() => setViewedTest(viewingNeighbour ? null : "neighbourView")} />
      )}
      {studio.banner}
      <StudioBar tools={studio.tools} panel={studio.panel} />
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
