import { useEffect, useMemo } from "react";
import { Color, type MeshStandardMaterial, SRGBColorSpace } from "three";
import type { House, Neighbour } from "@/core/contracts";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { STREET_TINTS } from "../materials/palette";
import { buildNeighbourMeshes } from "../mesh/neighbourMeshes";
import { satelliteUv } from "../satellite/groundGeometry";
import type { Satellite } from "../satellite/useSatellite";
import { photoMaterial } from "./Ground";

/** Placeholder blocks stand in when no buildings are mapped; over a real photo they would hide the real street. */
const isPlaceholder = (neighbour: Neighbour) => neighbour.id.startsWith("typical-");

/** The same building always gets the same colour, from its id. */
const tintOf = (id: string) => [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % STREET_TINTS.length;

interface Props { house: House; neighbours: Neighbour[]; materials: SurfaceMaterials; satellite: Satellite | null }

/**
 * The buildings around the plot at their real outlines and heights, each in one of the street's usual
 * colours. Over satellite imagery each roof shows its own rooftop from the photo.
 */
export function Neighbours({ house, neighbours, materials, satellite }: Props) {
  const shown = useMemo(() => (satellite ? neighbours.filter((n) => !isPlaceholder(n)) : neighbours), [neighbours, satellite]);
  const groups = useMemo(() => STREET_TINTS.map((_, i) => {
    const members = shown.filter((n) => tintOf(n.id) === i);
    return members.length ? buildNeighbourMeshes(members, satellite ? (point) => satelliteUv(house.plot, satellite, point) : undefined) : null;
  }), [shown, satellite, house.plot]);
  const walls = useMemo(() => STREET_TINTS.map(([r, g, b]) => {
    // Every surface material is a standard material; only the colour changes between buildings.
    const base = materials.neighbour as MeshStandardMaterial;
    const material = base.clone();
    material.color = base.color.clone().multiply(new Color().setRGB(r, g, b, SRGBColorSpace));
    return material;
  }), [materials.neighbour]);
  const roofPhoto = useMemo(() => satellite && photoMaterial(satellite.texture), [satellite]);
  useEffect(() => () => groups.forEach((g) => { g?.walls.dispose(); g?.roofs.dispose(); }), [groups]);
  useEffect(() => () => walls.forEach((m) => m.dispose()), [walls]);
  useEffect(() => () => roofPhoto?.dispose(), [roofPhoto]);
  if (shown.length === 0) return null;
  return (
    <group name="neighbours">
      {groups.map((meshes, i) => meshes && (
        <group key={i}>
          <mesh geometry={meshes.walls} material={walls[i]} castShadow receiveShadow />
          <mesh geometry={meshes.roofs} material={roofPhoto ?? materials.neighbourRoof} castShadow receiveShadow />
        </group>
      ))}
    </group>
  );
}
