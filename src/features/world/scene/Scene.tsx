import { OrbitControls } from "@react-three/drei";
import type { WorldProps } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import { HouseModel } from "../house/HouseModel";
import { useSurfaceMaterials } from "../hooks/useSurfaceMaterials";
import { Ground } from "./Ground";
import { Lighting } from "./Lighting";

const ORBIT_MIN_DISTANCE = 4;
const ORBIT_MAX_DISTANCE = 90;
/** Stop just above the horizon so the camera never goes under the ground. */
const ORBIT_MAX_POLAR = Math.PI / 2 - 0.05;

/** Everything inside the canvas. */
export function Scene({ house }: WorldProps) {
  const materials = useSurfaceMaterials(house.finishes);
  const target = planToWorld([house.plot.width / 2, house.plot.depth / 2, 1.2]);
  return (
    <>
      <Lighting house={house} />
      <Ground house={house} materials={materials} />
      <HouseModel house={house} materials={materials} />
      <OrbitControls makeDefault target={target} enableDamping minDistance={ORBIT_MIN_DISTANCE}
        maxDistance={ORBIT_MAX_DISTANCE} maxPolarAngle={ORBIT_MAX_POLAR} />
    </>
  );
}
