import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { type BufferGeometry, MeshStandardMaterial, type Object3D } from "three";
import type { House } from "@/core/contracts";
import type { FurnitureItem } from "@/core/layout/furniture";
import type { FacadeBox } from "../facade/facadeParts";
import { loadFurnitureModel } from "../furniture/models";
import type { SurfaceMaterials } from "../materials/createMaterials";
import type { Surface } from "../materials/surfaces";
import { QuadBuffer } from "../mesh/quadBuffer";
import { ART_SIZE, artSpots, coveCeilings, fanSpots, featureWalls, rugSpots } from "./decorParts";
import { abstractArt, latticeRug } from "./decorTextures";
import { themeFor } from "./themes";

/** Fan blades turn slowly, about one turn every two seconds. */
const FAN_SPEED = 3;
const FRAME = 0.035;

interface Props { house: House; items: FurnitureItem[]; materials: SurfaceMaterials; cutHeight: number | null }

function merge(boxes: FacadeBox[]): Partial<Record<Surface, BufferGeometry>> {
  const buffers = new Map<Surface, QuadBuffer>();
  for (const part of boxes) {
    const buffer = buffers.get(part.surface) ?? new QuadBuffer();
    buffers.set(part.surface, buffer);
    buffer.addBox(part.min, part.max);
  }
  return Object.fromEntries([...buffers].map(([surface, buffer]) => [surface, buffer.toGeometry()]));
}

/** False ceilings with glowing coves, wood feature walls, art, rugs and ceiling fans. */
export function Decor({ house, items, materials, cutHeight }: Props) {
  const geometry = useMemo(() => merge([...coveCeilings(house), ...featureWalls(house, items)]), [house, items]);
  const arts = useMemo(() => artSpots(house, items), [house, items]);
  const rugs = useMemo(() => rugSpots(house, items), [house, items]);
  const fans = useMemo(() => fanSpots(house), [house]);
  const theme = themeFor(house);
  const artMaterials = useMemo(() => arts.map((_, i) => new MeshStandardMaterial({ map: abstractArt(i + 3, theme.art), roughness: 0.7 })), [arts, theme]);
  const rugMaterial = useMemo(() => new MeshStandardMaterial({ map: latticeRug(theme.rug.base, theme.rug.line), roughness: 1 }), [theme]);
  const [fan, setFan] = useState<Object3D | null>(null);

  useEffect(() => () => Object.values(geometry).forEach((g) => g?.dispose()), [geometry]);
  useEffect(() => () => artMaterials.forEach((m) => { m.map?.dispose(); m.dispose(); }), [artMaterials]);
  useEffect(() => () => { rugMaterial.map?.dispose(); rugMaterial.dispose(); }, [rugMaterial]);
  useEffect(() => {
    let live = true;
    loadFurnitureModel({ id: "ceiling_fan" }).then((model) => { if (live && model) setFan(model.scene); });
    return () => { live = false; };
  }, []);
  const fanCopies = useMemo(() => (fan ? fans.map(() => fan.clone(true)) : []), [fan, fans]);

  useFrame((_, delta) => {
    for (const copy of fanCopies) copy.getObjectByName("ceiling_fan_blades")?.rotateY(delta * FAN_SPEED);
  });

  // When the house is cut open from above, anything higher than the cut hides with its floor.
  const below = (height: number) => cutHeight === null || height < cutHeight;
  return (
    <group name="decor">
      {(Object.keys(geometry) as Surface[]).map((surface) => (
        <mesh key={surface} geometry={geometry[surface]} material={materials[surface]} castShadow receiveShadow />
      ))}
      {arts.map((art, i) => (
        <group key={art.id} position={art.position} rotation={[0, art.rotationY, 0]} visible={below(art.position[1])}>
          <mesh material={materials.frame} position={[0, 0, -0.012]}>
            <boxGeometry args={[ART_SIZE.width + FRAME * 2, ART_SIZE.height + FRAME * 2, 0.024]} />
          </mesh>
          <mesh material={artMaterials[i]} position={[0, 0, 0.001]}>
            <planeGeometry args={[ART_SIZE.width, ART_SIZE.height]} />
          </mesh>
        </group>
      ))}
      {rugs.map((rug) => (
        <mesh key={rug.id} position={rug.position} rotation={[-Math.PI / 2, 0, 0]} material={rugMaterial} receiveShadow visible={below(rug.position[1])}>
          <planeGeometry args={rug.size} />
        </mesh>
      ))}
      {fanCopies.map((copy, i) => (
        <group key={fans[i].id} position={fans[i].position} visible={below(fans[i].position[1])}>
          <primitive object={copy} />
        </group>
      ))}
    </group>
  );
}
