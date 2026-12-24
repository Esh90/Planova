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

/** A corner plot's side garden is the sign of a second street along its right-hand edge. */
export const hasSideStreet = (house: House) => house.rooms.some((room) => room.id === "side-garden");

/** A drawn street with footpaths, and a side street on corner plots, used when there is no satellite photo. */
export function Street({ house, materials }: { house: House; materials: SurfaceMaterials }) {
  const { width, depth } = house.plot;
  const corner = hasSideStreet(house);
  const meshes = useMemo(() => {
    const [x0, x1] = [width / 2 - STREET_LENGTH / 2, width / 2 + STREET_LENGTH / 2];
    const road = new QuadBuffer();
    const kerb = new QuadBuffer();
    const addRoad = (ax: number, ay: number, bx: number, by: number) => {
      const [min, max] = planBox(ax, ay, bx, by, ROAD_LEVEL, ROAD_LEVEL);
      road.addBox(min, max, (face) => face === "+y");
    };
    const addPath = (ax: number, ay: number, bx: number, by: number) => {
      const [min, max] = planBox(Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by), 0, KERB_HEIGHT);
      kerb.addBox(min, max, (face) => face !== "-y");
    };
    const [roadNear, roadFar] = [-FOOTPATH, -FOOTPATH - STREET_WIDTH];
    addRoad(x0, roadFar, x1, roadNear);
    addPath(x0, roadFar, x1, roadFar - FOOTPATH);
    if (!corner) {
      addPath(x0, 0, x1, roadNear);
    } else {
      // The side street meets the front one at the corner; the near footpath stops either side of it.
      const [sideNear, sideFar, far] = [width + FOOTPATH, width + FOOTPATH + STREET_WIDTH, depth + STREET_LENGTH / 2];
      addRoad(sideNear, roadNear, sideFar, far);
      addPath(x0, 0, sideNear, roadNear);
      addPath(sideFar, 0, x1, roadNear);
      addPath(width, 0, sideNear, far);
      addPath(sideFar, 0, sideFar + FOOTPATH, far);
    }
    return { road: road.toGeometry(), kerb: kerb.toGeometry() };
  }, [width, depth, corner]);
  useEffect(() => () => { meshes.road.dispose(); meshes.kerb.dispose(); }, [meshes]);
  return (
    <group name="street">
      <mesh geometry={meshes.road} material={materials.street} receiveShadow />
      <mesh geometry={meshes.kerb} material={materials.kerb} receiveShadow castShadow />
    </group>
  );
}
