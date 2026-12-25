import { Box3, Color, type Material, Mesh, MeshStandardMaterial, type Object3D, SRGBColorSpace, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { type FurnitureKind, TV_CABINET_HEIGHT } from "@/core/layout/furniture";
import type { Tint } from "../materials/palette";

/**
 * Photo-scanned furniture from Poly Haven (CC0), in public/models/furniture. `turn` is how many
 * quarter turns the model needs so its front faces +z and its width runs along x.
 */
interface ModelSpec {
  id: string;
  turn?: 0 | 1 | 2 | 3;
  /**
   * One of the model's materials to re-cover in plain velvet, keeping its shape and stitching, and
   * which colour of the house's theme it takes.
   */
  upholster?: { material: string; role: "sofa" | "chair" };
}

/** Velvet is soft and matt. */
const VELVET_ROUGHNESS = 0.9;

export const FURNITURE_MODELS: Partial<Record<FurnitureKind, ModelSpec>> = {
  sofa: { id: "sofa_02", upholster: { material: "sofa_02", role: "sofa" } },
  loveseat: { id: "sofa_02", upholster: { material: "sofa_02", role: "sofa" } },
  armchair: { id: "modern_arm_chair_01", upholster: { material: "modern_arm_chair_01_pillow", role: "chair" } },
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
    });
    return { scene, size: box.getSize(new Vector3()), centre: box.getCenter(new Vector3()) };
  }).catch((error: unknown) => {
    console.warn(`Furniture model ${spec.id} could not load; using the built-in shape.`, error);
    return null;
  });
  cache.set(spec.id, loading);
  return loading;
}

const velvets = new Map<string, Material>();

/** A velvet copy of a material in the given colour, made once and shared by every piece that uses it. */
function velvet(base: MeshStandardMaterial, [r, g, b]: Tint): Material {
  const key = `${base.uuid}:${r},${g},${b}`;
  let made = velvets.get(key);
  if (!made) {
    const copy = base.clone();
    copy.map = null;
    copy.roughnessMap = null;
    copy.metalnessMap = null;
    copy.color = new Color().setRGB(r, g, b, SRGBColorSpace);
    copy.roughness = VELVET_ROUGHNESS;
    copy.metalness = 0;
    made = copy;
    velvets.set(key, made);
  }
  return made;
}

/** A copy of a model for one piece, with its upholstery in the colour given. */
export function upholstered(model: FurnitureModel, spec: ModelSpec, tint: Tint | null): Object3D {
  const copy = model.scene.clone(true);
  if (!spec.upholster || !tint) return copy;
  copy.traverse((node) => {
    if (node instanceof Mesh && node.material instanceof MeshStandardMaterial && node.material.name === spec.upholster?.material) {
      node.material = velvet(node.material, tint);
    }
  });
  return copy;
}

/** Uniform scale that fits a model inside its piece's footprint and height, without stretching it. */
export function fitScale(item: { kind: FurnitureKind; w: number; d: number; h: number; facing: string }, model: FurnitureModel): number {
  const sideways = item.facing === "left" || item.facing === "right";
  const [width, depth] = sideways ? [item.d, item.w] : [item.w, item.d];
  // The TV unit's height includes the TV, but the scanned model is only the cabinet.
  const height = item.kind === "tvUnit" ? TV_CABINET_HEIGHT : item.h;
  return Math.min(width / model.size.x, depth / model.size.z, height / model.size.y);
}
