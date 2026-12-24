import { useEffect, useMemo } from "react";
import type { Neighbour } from "@/core/contracts";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { buildNeighbourMeshes } from "../mesh/neighbourMeshes";

/** Neighbouring buildings as plain blocks with windows, at their estimated or entered heights. */
export function Neighbours({ neighbours, materials }: { neighbours: Neighbour[]; materials: SurfaceMaterials }) {
  const meshes = useMemo(() => buildNeighbourMeshes(neighbours), [neighbours]);
  useEffect(() => () => { meshes.walls.dispose(); meshes.roofs.dispose(); }, [meshes]);
  if (neighbours.length === 0) return null;
  return (
    <group name="neighbours">
      <mesh geometry={meshes.walls} material={materials.neighbour} castShadow receiveShadow />
      <mesh geometry={meshes.roofs} material={materials.neighbourRoof} castShadow receiveShadow />
    </group>
  );
}
