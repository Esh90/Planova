import { useEffect, useMemo } from "react";
import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { type FacadeMeshes, buildFacadeMeshes } from "../facade/facadeMeshes";
import { buildFloorMeshes, type FloorMeshes } from "../mesh/floorMeshes";
import { buildSlabMeshes, type SlabMeshes } from "../mesh/slabMeshes";
import { buildStairMeshes, type StairMeshes } from "../mesh/stairMeshes";
import { buildWallMeshes, type WallMeshes } from "../mesh/wallMeshes";

export interface HouseMeshes {
  walls: WallMeshes; slabs: SlabMeshes; floors: FloorMeshes; stairs: StairMeshes | null; facade: FacadeMeshes;
}

function allGeometries(meshes: HouseMeshes): BufferGeometry[] {
  return [
    ...Object.values(meshes.walls), ...Object.values(meshes.slabs), ...Object.values(meshes.floors),
    ...(meshes.stairs ? Object.values(meshes.stairs) : []), ...Object.values(meshes.facade.bySurface),
  ];
}

/** Builds the house's geometry once per plan change and frees the old buffers. */
export function useHouseMeshes(house: House): HouseMeshes {
  const { rooms, openings, storeyHeight, finishes } = house;
  const meshes = useMemo(() => {
    const plan = { ...house, rooms, openings, storeyHeight, finishes };
    const facade = buildFacadeMeshes(plan);
    return {
      walls: buildWallMeshes(plan, facade.replacedWalls), slabs: buildSlabMeshes(plan),
      floors: buildFloorMeshes(plan), stairs: buildStairMeshes(plan), facade,
    };
    // Rebuild only when the plan changes, not when an unrelated field does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, openings, storeyHeight, finishes.floor, finishes.style]);
  useEffect(() => () => allGeometries(meshes).forEach((geometry) => geometry.dispose()), [meshes]);
  return meshes;
}
