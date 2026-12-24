import { useEffect, useMemo } from "react";
import type { House } from "@/core/contracts";
import { GROUND_SIZE } from "../constants";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { QuadBuffer, planBox } from "../mesh/quadBuffer";

/** Just below the house's ground floor finish, so the two never flicker. */
const GROUND_LEVEL = -0.005;

/** Open ground around the plot, centred on it, with textures at real-world size. */
export function Ground({ house, materials }: { house: House; materials: SurfaceMaterials }) {
  const { width, depth } = house.plot;
  const geometry = useMemo(() => {
    const buffer = new QuadBuffer();
    const half = GROUND_SIZE / 2;
    const [min, max] = planBox(width / 2 - half, depth / 2 - half, width / 2 + half, depth / 2 + half, GROUND_LEVEL, GROUND_LEVEL);
    buffer.addBox(min, max, (face) => face === "+y");
    return buffer.toGeometry();
  }, [width, depth]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={materials.ground} receiveShadow />;
}
