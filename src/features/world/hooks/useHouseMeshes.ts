import { useEffect, useMemo } from "react";
import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { buildFloorMeshes, type FloorMeshes } from "../mesh/floorMeshes";
import { buildSlabMeshes, type SlabMeshes } from "../mesh/slabMeshes";
import { buildStairMeshes, type StairMeshes } from "../mesh/stairMeshes";
import { buildWallMeshes, type WallMeshes } from "../mesh/wallMeshes";

export interface HouseMeshes { walls: WallMeshes; slabs: SlabMeshes; floors: FloorMeshes; stairs: StairMeshes | null }

function allGeometries(meshes: HouseMeshes): BufferGeometry[] {
  return [
    ...Object.values(meshes.walls), ...Object.values(meshes.slabs), ...Object.values(meshes.floors),
    ...(meshes.stairs ? Object.values(meshes.stairs) : []),
  ];
}

/** Builds the house's geometry once per plan change and frees the old buffers. */
export function useHouseMeshes(house: House): HouseMeshes {
  const { rooms, openings, storeyHeight, finishes } = house;
  const meshes = useMemo(() => {
    const plan = { ...house, rooms, openings, storeyHeight, finishes };
    return {
      walls: buildWallMeshes(plan), slabs: buildSlabMeshes(plan),
      floors: buildFloorMeshes(plan), stairs: buildStairMeshes(plan),
    };
    // Rebuild only when the plan changes, not when an unrelated field does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, openings, storeyHeight, finishes.floor]);
  useEffect(() => () => allGeometries(meshes).forEach((geometry) => geometry.dispose()), [meshes]);
  return meshes;
}
