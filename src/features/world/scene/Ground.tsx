import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import { GROUND_SIZE } from "../constants";
import type { SurfaceMaterials } from "../materials/createMaterials";

/** Open ground around the plot, centred on it. */
export function Ground({ house, materials }: { house: House; materials: SurfaceMaterials }) {
  const center = planToWorld([house.plot.width / 2, house.plot.depth / 2, -0.005]);
  return (
    <mesh position={center} rotation={[-Math.PI / 2, 0, 0]} material={materials.ground} receiveShadow>
      <planeGeometry args={[GROUND_SIZE, GROUND_SIZE]} />
    </mesh>
  );
}
