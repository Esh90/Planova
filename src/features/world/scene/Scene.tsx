import type { RefObject } from "react";
import type { WorldProps } from "@/core/contracts";
import { OrbitRig } from "../controls/OrbitRig";
import { WalkControls } from "../controls/WalkControls";
import type { WalkInput } from "../controls/walkInput";
import { HouseModel } from "../house/HouseModel";
import { useSurfaceMaterials } from "../hooks/useSurfaceMaterials";
import { Ground } from "./Ground";
import { Lighting } from "./Lighting";

interface Props extends WorldProps { walkInputRef: RefObject<WalkInput> }

/** Everything inside the canvas. */
export function Scene({ house, neighbours, mode, walkInputRef }: Props) {
  const materials = useSurfaceMaterials(house.finishes);
  return (
    <>
      <Lighting house={house} />
      <Ground house={house} materials={materials} />
      <HouseModel house={house} materials={materials} />
      {mode === "walk" ? <WalkControls house={house} neighbours={neighbours} inputRef={walkInputRef} /> : <OrbitRig house={house} />}
    </>
  );
}
