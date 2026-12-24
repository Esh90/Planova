import { PerformanceMonitor } from "@react-three/drei";
import { type RefObject, useEffect, useRef } from "react";
import type { WorldProps } from "@/core/contracts";
import { OrbitRig } from "../controls/OrbitRig";
import { WalkControls } from "../controls/WalkControls";
import type { WalkInput } from "../controls/walkInput";
import { Evidence } from "../evidence/Evidence";
import { evidenceFocus } from "../evidence/focus";
import { NeighbourCamera } from "../evidence/NeighbourCamera";
import { HouseModel } from "../house/HouseModel";
import { cutawayHeight, useCutaway } from "../hooks/useCutaway";
import { useSurfaceMaterials } from "../hooks/useSurfaceMaterials";
import type { Satellite } from "../satellite/useSatellite";
import { Effects } from "./Effects";
import { Ground } from "./Ground";
import { InteriorLights } from "./InteriorLights";
import { Intro } from "./Intro";
import { Lighting } from "./Lighting";
import { Neighbours } from "./Neighbours";
import type { Quality } from "./quality";
import { Rise } from "./Rise";
import { Street } from "./Street";

interface Props extends WorldProps {
  walkInputRef: RefObject<WalkInput>;
  quality: Quality;
  onSlow: () => void;
  satellite: Satellite | null;
  introDone: boolean;
  onIntroDone: () => void;
  /** Looking out of the neighbour's window that the active test points from. */
  viewingNeighbour: boolean;
}

/** Everything inside the canvas. */
export function Scene(props: Props) {
  const { house, neighbours, mode, activeTest, walkInputRef, quality, onSlow, satellite, introDone, onIntroDone, viewingNeighbour } = props;
  const rays = activeTest?.evidence.rays;
  const materials = useSurfaceMaterials(house.finishes);
  const riseRef = useRef(introDone ? 1 : 0);
  // From above, the roof would hide a test's evidence, so the house opens like a doll's house.
  const cut = mode === "orbit" && !viewingNeighbour ? cutawayHeight(house, activeTest) : null;
  useCutaway(materials, cut);
  const focus = cut === null ? null : evidenceFocus(house, activeTest);

  // Walking straight away skips the flight; the house must already be standing.
  useEffect(() => {
    if (mode === "walk" && !introDone) onIntroDone();
  }, [mode, introDone, onIntroDone]);
  useEffect(() => {
    if (introDone) riseRef.current = 1;
  }, [introDone]);

  return (
    <>
      <PerformanceMonitor onDecline={onSlow} flipflops={2} onFallback={onSlow} />
      <Lighting house={house} quality={quality} />
      <Ground house={house} materials={materials} satellite={satellite} />
      {!satellite && <Street house={house} materials={materials} />}
      <Neighbours neighbours={neighbours} materials={materials} />
      <Rise riseRef={riseRef}>
        <HouseModel house={house} materials={materials} />
        {cut === null && <InteriorLights house={house} />}
      </Rise>
      {activeTest && <Evidence house={house} test={activeTest} fromNeighbour={viewingNeighbour} />}
      {viewingNeighbour && rays ? <NeighbourCamera rays={rays} /> : (
        <>
          {mode === "walk" && <WalkControls house={house} neighbours={neighbours} inputRef={walkInputRef} />}
          {mode !== "walk" && (introDone ? <OrbitRig house={house} focus={focus} /> : <Intro house={house} riseRef={riseRef} onDone={onIntroDone} />)}
        </>
      )}
      <Effects quality={quality} />
    </>
  );
}
