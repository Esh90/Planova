import { Box3, type Object3D, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Color, Mesh, MeshStandardMaterial, SRGBColorSpace } from "three";
import { type FurnitureKind, TV_CABINET_HEIGHT } from "@/core/layout/furniture";
import { type Tint, VELVET_NAVY, VELVET_ORANGE } from "../materials/palette";

/**
 * Photo-scanned furniture from Poly Haven (CC0), in public/models/furniture. `turn` is how many
 * quarter turns the model needs so its front faces +z and its width runs along x.
 */
interface ModelSpec {
  id: string;
  turn?: 0 | 1 | 2 | 3;
  /** Re-covers one of the model's materials in a plain velvet colour, keeping its shape and stitching. */
  upholster?: { material: string; tint: Tint };
}

/** Velvet is soft and matt. */
const VELVET_ROUGHNESS = 0.9;

export const FURNITURE_MODELS: Partial<Record<FurnitureKind, ModelSpec>> = {
  sofa: { id: "sofa_02", upholster: { material: "sofa_02", tint: VELVET_NAVY } },
  loveseat: { id: "sofa_02", upholster: { material: "sofa_02", tint: VELVET_NAVY } },
  armchair: { id: "modern_arm_chair_01", upholster: { material: "modern_arm_chair_01_pillow", tint: VELVET_ORANGE } },
  coffeeTable: { id: "modern_coffee_table_01" },
  tvUnit: { id: "modern_wooden_cabinet" },
  sideTable: { id: "side_table_01" },
  desk: { id: "wooden_table_02" },
  wardrobe: { id: "drawer_cabinet" },
  smallWardrobe: { id: "drawer_cabinet" },
  shelf: { id: "wooden_display_shelves_01" },
  plant: { id: "potted_plant_04" },
  bigPlant: { id: "potted_plant_02" },
  outdoorSet: { id: "outdoor_table_chair_set_01", turn: 1 },
};

/** A loaded model, turned to face +z, with its size so each copy can be fitted to its footprint. */
export interface FurnitureModel { scene: Object3D; size: Vector3; centre: Vector3 }

const cache = new Map<string, Promise<FurnitureModel | null>>();

export function loadFurnitureModel(spec: ModelSpec): Promise<FurnitureModel | null> {
  const cached = cache.get(spec.id);
  if (cached) return cached;
  const url = `/models/furniture/${spec.id}/${spec.id}.gltf`;
  const loading = new GLTFLoader().loadAsync(url).then((gltf) => {
    const scene = gltf.scene;
    scene.rotation.y = ((spec.turn ?? 0) * Math.PI) / 2;
    scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(scene);
    scene.traverse((node) => {
      node.castShadow = true;
      node.receiveShadow = true;
      const material = node instanceof Mesh ? node.material : null;
      if (spec.upholster && material instanceof MeshStandardMaterial && material.name === spec.upholster.material) {
        const [r, g, b] = spec.upholster.tint;
        material.map = null;
        material.color = new Color().setRGB(r, g, b, SRGBColorSpace);
        material.roughnessMap = null;
        material.metalnessMap = null;
        material.roughness = VELVET_ROUGHNESS;
        material.metalness = 0;
        material.needsUpdate = true;
      }
    });
    return { scene, size: box.getSize(new Vector3()), centre: box.getCenter(new Vector3()) };
  }).catch((error: unknown) => {
    console.warn(`Furniture model ${spec.id} could not load; using the built-in shape.`, error);
    return null;
  });
  cache.set(spec.id, loading);
  return loading;
}

/** Uniform scale that fits a model inside its piece's footprint and height, without stretching it. */
export function fitScale(item: { kind: FurnitureKind; w: number; d: number; h: number; facing: string }, model: FurnitureModel): number {
  const sideways = item.facing === "left" || item.facing === "right";
  const [width, depth] = sideways ? [item.d, item.w] : [item.w, item.d];
  // The TV unit's height includes the TV, but the scanned model is only the cabinet.
  const height = item.kind === "tvUnit" ? TV_CABINET_HEIGHT : item.h;
  return Math.min(width / model.size.x, depth / model.size.z, height / model.size.y);
}
