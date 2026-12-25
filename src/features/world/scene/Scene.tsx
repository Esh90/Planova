import { PerformanceMonitor } from "@react-three/drei";
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WorldProps } from "@/core/contracts";
import { AvatarMode } from "../avatar/AvatarMode";
import { avatarRoute, routeCutHeight } from "../avatar/route";
import { OrbitRig } from "../controls/OrbitRig";
import { HouseBeacon } from "./HouseBeacon";
import { Warmup } from "./Warmup";
import { WalkControls } from "../controls/WalkControls";
import type { WalkInput } from "../controls/walkInput";
import { Evidence } from "../evidence/Evidence";
import { evidenceFocus, houseFocus } from "../evidence/focus";
import { NeighbourCamera } from "../evidence/NeighbourCamera";
import { HouseModel } from "../house/HouseModel";
import { Landscape } from "../landscape/Landscape";
import { CUT_ABOVE_FLOOR, cutawayHeight, useCutaway } from "../hooks/useCutaway";
import { useFurniture } from "../hooks/useFurniture";
import { useSurfaceMaterials } from "../hooks/useSurfaceMaterials";
import type { Satellite } from "../satellite/useSatellite";
import { PresenceContext, usePresenceStore } from "../smart/presence";
import { BuildSequence } from "../build/BuildSequence";
import type { BuildStage } from "../build/buildStages";
import { TapeMeasure } from "../studio/TapeMeasure";
import { PhotoCapture } from "../studio/PhotoCapture";
import { CinematicTour } from "../studio/CinematicTour";
import { FamilyDay, familyCutHeight } from "../family/FamilyDay";
import { SunHeatMap } from "../sunmap/SunHeatMap";
import type { SunlightMap } from "@/core/geometry";
import { Effects } from "./Effects";
import { Ground } from "./Ground";
import { InteriorLights } from "./InteriorLights";
import { Intro } from "./Intro";
import { Lighting } from "./Lighting";
import type { LightState } from "../daylight/daylight";
import { useGlow } from "../daylight/useGlow";
import { Neighbours } from "./Neighbours";
import type { Quality } from "./quality";
import { Rise } from "./Rise";
import { Street } from "./Street";
import { Haze } from "./Haze";

interface Props extends WorldProps {
  walkInputRef: RefObject<WalkInput>;
  quality: Quality;
  onSlow: () => void;
  satellite: Satellite | null;
  introDone: boolean;
  onIntroDone: () => void;
  /** The first heavy frames are over and the view can be shown; the opening flight waits for this. */
  warm: boolean;
  onWarm: () => void;
  /** Looking out of the neighbour's window that the active test points from. */
  viewingNeighbour: boolean;
  /** Sun, sky and lamps for the chosen day and hour. */
  light: LightState;
  /** While the build time-lapse plays: called as each step starts, and with null when it ends. */
  build: { onStage: (stage: BuildStage | null, step: number, steps: number) => void; furnished: boolean } | null;
  /** Click two points to measure between them. */
  measuring: boolean;
  /** The test whose view to keep, even while its evidence is hidden, so before and after line up. */
  viewTest: WorldProps["activeTest"];
  /** The hour of a day in the house, with the family going about it; null when not shown. */
  familyHour: number | null;
  /** Hours of sun painted on one storey's floors; null when not shown. */
  sunMap: { map: SunlightMap; floor: number } | null;
  /** Each photo asked for, and where the finished photo goes. */
  photo: { request: number; onPhoto: (blob: Blob) => void };
  /** While a tour video records: the camera flies round the house, then this is called. */
  onTourDone: (() => void) | null;
}

/** Everything inside the canvas. */
export function Scene(props: Props) {
  const { house, neighbours, mode, activeTest, walkInputRef, quality, onSlow, satellite, introDone, onIntroDone, warm, onWarm, viewingNeighbour, light, build, measuring, viewTest, familyHour, sunMap, photo, onTourDone } = props;
  const rays = activeTest?.evidence.rays;
  const materials = useSurfaceMaterials(house.finishes);
  const riseRef = useRef(introDone ? 1 : 0);
  const furniture = useFurniture(house);
  const presenceRef = usePresenceStore();
  useGlow(materials, light.glow);
  const route = useMemo(() => (mode === "avatar" ? avatarRoute(house, activeTest) : null), [mode, house, activeTest]);
  const [reached, setReached] = useState<ReadonlySet<string>>(new Set());
  // The floor the walker is on, so the house is cut just above it and the camera can see in.
  const [walkFloor, setWalkFloor] = useState(0);
  const onRoom = useCallback((id: string | null) => {
    if (id) setReached((rooms) => (rooms.has(id) ? rooms : new Set(rooms).add(id)));
    const floor = house.rooms.find((room) => room.id === id)?.floor;
    if (floor !== undefined) setWalkFloor(floor);
  }, [house]);
  const onRestart = useCallback(() => setReached(new Set()), []);

  // From above, the roof would hide a test's evidence, so the house opens like a doll's house.
  const family = familyHour !== null && mode === "orbit" && !viewingNeighbour && !build;
  const sun = sunMap !== null && mode === "orbit" && !viewingNeighbour && !build ? sunMap : null;
  const cut = sun ? sun.floor * house.storeyHeight + CUT_ABOVE_FLOOR : family ? familyCutHeight(house, CUT_ABOVE_FLOOR) : viewingNeighbour || build ? null
    : mode === "orbit" ? cutawayHeight(house, viewTest)
      : mode === "avatar" ? (route && !activeTest ? walkFloor * house.storeyHeight + CUT_ABOVE_FLOOR : routeCutHeight(house, route, CUT_ABOVE_FLOOR)) : null;
  useCutaway(materials, cut);
  const topFloor = Math.max(...house.rooms.map((room) => room.floor));
  const focus = sun ? houseFocus(house, sun.floor, "sun") : family ? houseFocus(house, topFloor, "family")
    : cut === null ? null : evidenceFocus(house, viewTest);

  // Walking straight away skips the flight; the house must already be standing.
  useEffect(() => {
    if (mode !== "orbit" && !introDone) onIntroDone();
  }, [mode, introDone, onIntroDone]);
  useEffect(() => {
    if (introDone) riseRef.current = 1;
  }, [introDone]);

  return (
    <PresenceContext value={presenceRef}>
      <PerformanceMonitor onDecline={onSlow} flipflops={2} onFallback={onSlow} />
      <Lighting house={house} quality={quality} light={light} />
      {satellite && <Haze light={light} />}
      <TapeMeasure active={measuring}>
        <Ground house={house} materials={materials} satellite={satellite} />
        {!satellite && <Street house={house} materials={materials} />}
        <Landscape house={house} materials={materials} onFootpath={!satellite} />
        <Neighbours house={house} neighbours={neighbours} materials={materials} satellite={satellite} />
        <Rise riseRef={riseRef}>
          {/* While building, the furniture waits for the last step; a cut below the ground hides it. */}
          <HouseModel house={house} furniture={furniture.items} materials={materials} cutHeight={(build && !build.furnished) || sun ? -1 : cut} />
          {(cut === null || family) && !build && <InteriorLights house={house} light={light} />}
          {build && <BuildSequence house={house} materials={materials} onStage={build.onStage} />}
        </Rise>
        {sun && <SunHeatMap house={house} map={sun.map} floor={sun.floor} />}
        {family && <FamilyDay house={house} hour={familyHour} colliders={furniture.colliders} materials={materials} />}
      </TapeMeasure>
      {activeTest && <Evidence house={house} test={activeTest} fromNeighbour={viewingNeighbour} reachedRooms={route ? reached : undefined} />}
      {viewingNeighbour && rays ? <NeighbourCamera rays={rays} /> : (
        <>
          {mode === "walk" && <WalkControls house={house} neighbours={neighbours} furniture={furniture.colliders} inputRef={walkInputRef} />}
          {mode === "avatar" && route && (
            <AvatarMode house={house} route={route} neighbours={neighbours} furniture={furniture.colliders} materials={materials} onRoom={onRoom} onRestart={onRestart} />
          )}
          {onTourDone && mode === "orbit" && <CinematicTour house={house} onDone={onTourDone} />}
          {!(onTourDone && mode === "orbit") && (mode === "orbit" || (mode === "avatar" && !route)) && (introDone
            ? <OrbitRig house={house} focus={focus} />
            : warm ? <Intro house={house} riseRef={riseRef} onDone={onIntroDone} /> : null)}
        </>
      )}
      {mode === "orbit" && <HouseBeacon house={house} />}
      {!warm && <Warmup onReady={onWarm} />}
      <PhotoCapture request={photo.request} onPhoto={photo.onPhoto} />
      <Effects quality={quality} />
    </PresenceContext>
  );
}
