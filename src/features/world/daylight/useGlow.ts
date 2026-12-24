import { useEffect } from "react";
import { MeshStandardMaterial } from "three";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { SURFACE_LOOKS } from "../materials/palette";

/** Lamps and LED strips glow by this much of their own brightness; dusk turns them up, daylight down. */
export function useGlow(materials: SurfaceMaterials, strength: number): void {
  useEffect(() => {
    const glowing = (["glow", "cove"] as const).map((surface) => ({ material: materials[surface], base: SURFACE_LOOKS[surface].glow ?? 1 }));
    glowing.forEach(({ material, base }) => {
      if (material instanceof MeshStandardMaterial) material.emissiveIntensity = base * strength;
    });
  }, [materials, strength]);
}
