import { useEffect, useMemo } from "react";
import type { House } from "@/core/contracts";
import type { SurfaceMaterials } from "../materials/createMaterials";
import type { Surface } from "../materials/surfaces";
import { buildFurnitureMeshes } from "./furnitureMeshes";

/** Furniture in every room, rebuilt only when the rooms or doors change. */
export function Furniture({ house, materials }: { house: House; materials: SurfaceMaterials }) {
  const { rooms, openings, storeyHeight } = house;
  // Only the plan's shape matters here, not its finishes.
  const meshes = useMemo(() => buildFurnitureMeshes({ ...house, rooms, openings, storeyHeight }), [rooms, openings, storeyHeight]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => Object.values(meshes).forEach((geometry) => geometry?.dispose()), [meshes]);
  return (
    <group name="furniture">
      {(Object.keys(meshes) as Surface[]).map((surface) => (
        <mesh key={surface} geometry={meshes[surface]} material={materials[surface]} castShadow receiveShadow />
      ))}
    </group>
  );
}
