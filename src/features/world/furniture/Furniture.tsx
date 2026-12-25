import { useEffect, useMemo } from "react";
import type { House } from "@/core/contracts";
import type { FurnitureItem } from "@/core/layout/furniture";
import type { SurfaceMaterials } from "../materials/createMaterials";
import type { Surface } from "../materials/surfaces";
import { buildFurnitureMeshes } from "./furnitureMeshes";
import { FurnitureModels } from "./FurnitureModels";
import { useFurnitureModels } from "./useFurnitureModels";

interface Props { house: House; items: FurnitureItem[]; materials: SurfaceMaterials; cutHeight: number | null }

/** Furniture in every room: scanned models where we have them, built shapes for the rest. */
export function Furniture({ house, items, materials, cutHeight }: Props) {
  const models = useFurnitureModels(items);
  const { storeyHeight } = house;
  // The pieces already carry their rooms and floors; only the storey height is needed besides.
  const meshes = useMemo(() => buildFurnitureMeshes(house, items, models), [items, models, storeyHeight]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => Object.values(meshes).forEach((geometry) => geometry?.dispose()), [meshes]);
  return (
    <group name="furniture">
      {(Object.keys(meshes) as Surface[]).map((surface) => (
        <mesh key={surface} geometry={meshes[surface]} material={materials[surface]} castShadow receiveShadow />
      ))}
      <FurnitureModels house={house} items={items} models={models} cutHeight={cutHeight} />
    </group>
  );
}
