import { Color, DoubleSide, type Material, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace } from "three";
import type { House } from "@/core/contracts";
import { ACCENTS, SURFACE_LOOKS, type SurfaceLook, WALL_PAINTS, findNamed } from "./palette";
import { patternTextures } from "./proceduralTextures";
import type { Surface } from "./surfaces";

export type SurfaceMaterials = Record<Surface, Material>;

const colorOf = ([r, g, b]: SurfaceLook["tint"]) => new Color().setRGB(r, g, b, SRGBColorSpace);

function standard(look: SurfaceLook): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: colorOf(look.tint), roughness: look.roughness, metalness: look.metalness ?? 0 });
  material.envMapIntensity = look.sky ?? 1;
  if (look.pattern) {
    const { map, bump } = patternTextures(look.pattern);
    material.map = map;
    if (look.bump) {
      material.bumpMap = bump;
      material.bumpScale = look.bump;
    }
  }
  return material;
}

function glass(look: SurfaceLook): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    color: colorOf(look.tint), roughness: look.roughness, metalness: 0, transparent: true,
    opacity: look.opacity ?? 1, depthWrite: false, side: DoubleSide, envMapIntensity: 1.4,
  });
}

/** Looks after the user's chosen finishes are applied. */
export function surfaceLooks(finishes: House["finishes"]): Record<Surface, SurfaceLook> {
  const paint = findNamed(WALL_PAINTS, finishes.wall);
  const accent = findNamed(ACCENTS, finishes.accent);
  return {
    ...SURFACE_LOOKS,
    wallInterior: paint ? { ...SURFACE_LOOKS.wallInterior, tint: paint } : SURFACE_LOOKS.wallInterior,
    accent: accent ?? SURFACE_LOOKS.accent,
    slats: accent && !accent.metalness ? { ...SURFACE_LOOKS.slats, tint: accent.tint } : SURFACE_LOOKS.slats,
  };
}

/** One material per surface. The caller disposes them. */
export function createMaterials(finishes: House["finishes"]): SurfaceMaterials {
  const looks = surfaceLooks(finishes);
  const materials = {} as SurfaceMaterials;
  for (const surface of Object.keys(looks) as Surface[]) {
    const look = looks[surface];
    materials[surface] = look.opacity !== undefined ? glass(look) : standard(look);
  }
  return materials;
}
