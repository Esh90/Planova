import { useEffect, useMemo } from "react";
import type { House } from "@/core/contracts";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { QuadBuffer, planBox } from "../mesh/quadBuffer";

/** The street in front of the plot, in metres. The sample plan's street is 9 m wide. */
const STREET_WIDTH = 9;
const FOOTPATH = 2;
const STREET_LENGTH = 160;
const KERB_HEIGHT = 0.15;
const ROAD_LEVEL = 0.002;

/** A drawn street with footpaths, used when there is no satellite photo of the real one. */
export function Street({ house, materials }: { house: House; materials: SurfaceMaterials }) {
  const { width } = house.plot;
  const meshes = useMemo(() => {
    const [x0, x1] = [width / 2 - STREET_LENGTH / 2, width / 2 + STREET_LENGTH / 2];
    const road = new QuadBuffer();
    const kerb = new QuadBuffer();
    const [roadNear, roadFar] = [-FOOTPATH, -FOOTPATH - STREET_WIDTH];
    const [min, max] = planBox(x0, roadFar, x1, roadNear, ROAD_LEVEL, ROAD_LEVEL);
    road.addBox(min, max, (face) => face === "+y");
    for (const [near, far] of [[0, roadNear], [roadFar, roadFar - FOOTPATH]]) {
      const [kMin, kMax] = planBox(x0, Math.min(near, far), x1, Math.max(near, far), 0, KERB_HEIGHT);
      kerb.addBox(kMin, kMax, (face) => face !== "-y");
    }
    return { road: road.toGeometry(), kerb: kerb.toGeometry() };
  }, [width]);
  useEffect(() => () => { meshes.road.dispose(); meshes.kerb.dispose(); }, [meshes]);
  return (
    <group name="street">
      <mesh geometry={meshes.road} material={materials.street} receiveShadow />
      <mesh geometry={meshes.kerb} material={materials.kerb} receiveShadow castShadow />
    </group>
  );
}
