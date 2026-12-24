import { PerformanceMonitor } from "@react-three/drei";
import type { RefObject } from "react";
import type { WorldProps } from "@/core/contracts";
import { OrbitRig } from "../controls/OrbitRig";
import { WalkControls } from "../controls/WalkControls";
import type { WalkInput } from "../controls/walkInput";
import { HouseModel } from "../house/HouseModel";
import { useSurfaceMaterials } from "../hooks/useSurfaceMaterials";
import { Effects } from "./Effects";
import { Ground } from "./Ground";
import { InteriorLights } from "./InteriorLights";
import { Lighting } from "./Lighting";
import type { Quality } from "./quality";

interface Props extends WorldProps {
  walkInputRef: RefObject<WalkInput>;
  quality: Quality;
  onSlow: () => void;
}

/** Everything inside the canvas. */
export function Scene({ house, neighbours, mode, walkInputRef, quality, onSlow }: Props) {
  const materials = useSurfaceMaterials(house.finishes);
  return (
    <>
      <PerformanceMonitor onDecline={onSlow} flipflops={2} onFallback={onSlow} />
      <Lighting house={house} quality={quality} />
      <Ground house={house} materials={materials} />
      <HouseModel house={house} materials={materials} />
      <InteriorLights house={house} />
      {mode === "walk" ? <WalkControls house={house} neighbours={neighbours} inputRef={walkInputRef} /> : <OrbitRig house={house} />}
      <Effects quality={quality} />
    </>
  );
}
