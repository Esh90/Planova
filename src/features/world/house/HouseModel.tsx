import type { House } from "@/core/contracts";
import type { FurnitureItem } from "@/core/layout/furniture";
import { useHouseMeshes } from "../hooks/useHouseMeshes";
import type { SurfaceMaterials } from "../materials/createMaterials";
import type { FloorSurface, Surface } from "../materials/surfaces";
import { Furniture } from "../furniture/Furniture";
import { Decor } from "../interior/Decor";
import { Doors } from "./Doors";
import { Windows } from "./Windows";

interface Props { house: House; furniture: FurnitureItem[]; materials: SurfaceMaterials; cutHeight: number | null }

/** The whole house, drawn from the plan. Every surface comes from `house`; nothing keeps its own copy. */
export function HouseModel({ house, furniture, materials, cutHeight }: Props) {
  const { walls, slabs, floors, stairs, facade } = useHouseMeshes(house);
  return (
    <group name="house">
      <mesh geometry={walls.interior} material={materials.wallInterior} castShadow receiveShadow />
      <mesh geometry={walls.exterior} material={materials.wallExterior} castShadow receiveShadow />
      <mesh geometry={walls.boundary} material={materials.boundary} castShadow receiveShadow />
      <mesh geometry={slabs.ceiling} material={materials.ceiling} receiveShadow />
      <mesh geometry={slabs.roof} material={materials.roof} castShadow receiveShadow />
      {(Object.keys(floors) as FloorSurface[]).map((surface) => (
        <mesh key={surface} geometry={floors[surface]} material={materials[surface]} receiveShadow />
      ))}
      {stairs && (
        <>
          <mesh geometry={stairs.steps} material={materials.terrazzo} castShadow receiveShadow />
          <mesh geometry={stairs.railing} material={materials.metal} castShadow />
        </>
      )}
      {(Object.keys(facade.bySurface) as Surface[]).map((surface) => (
        <mesh key={`facade-${surface}`} geometry={facade.bySurface[surface]} material={materials[surface]} castShadow receiveShadow />
      ))}
      <Windows house={house} materials={materials} />
      <Doors house={house} materials={materials} />
      <Furniture house={house} items={furniture} materials={materials} cutHeight={cutHeight} />
      <Decor house={house} items={furniture} materials={materials} cutHeight={cutHeight} />
    </group>
  );
}
