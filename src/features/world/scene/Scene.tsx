import { PerformanceMonitor } from "@react-three/drei";
import { type RefObject, useEffect, useRef } from "react";
import type { WorldProps } from "@/core/contracts";
import { OrbitRig } from "../controls/OrbitRig";
import { WalkControls } from "../controls/WalkControls";
import type { WalkInput } from "../controls/walkInput";
import { HouseModel } from "../house/HouseModel";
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
}

/** Everything inside the canvas. */
export function Scene(props: Props) {
  const { house, neighbours, mode, walkInputRef, quality, onSlow, satellite, introDone, onIntroDone } = props;
  const materials = useSurfaceMaterials(house.finishes);
  const riseRef = useRef(introDone ? 1 : 0);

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
        <InteriorLights house={house} />
      </Rise>
      {mode === "walk" && <WalkControls house={house} neighbours={neighbours} inputRef={walkInputRef} />}
      {mode !== "walk" && (introDone ? <OrbitRig house={house} /> : <Intro house={house} riseRef={riseRef} onDone={onIntroDone} />)}
      <Effects quality={quality} />
    </>
  );
}
