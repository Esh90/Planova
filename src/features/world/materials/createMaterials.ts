import { Color, DoubleSide, type Material, MeshPhysicalMaterial, MeshStandardMaterial, SRGBColorSpace } from "three";
import type { House } from "@/core/contracts";
import { ACCENTS, EXTERIOR_BY_STYLE, SURFACE_LOOKS, type SurfaceLook, WALL_PAINTS, findNamed } from "./palette";
import { patternTextures } from "./proceduralTextures";
import { type Scan, loadScan, scanFor } from "./scans";
import type { Surface } from "./surfaces";

export type SurfaceMaterials = Record<Surface, Material>;

const colorOf = ([r, g, b]: SurfaceLook["tint"]) => new Color().setRGB(r, g, b, SRGBColorSpace);

function standard(look: SurfaceLook): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color: colorOf(look.tint), roughness: look.roughness, metalness: look.metalness ?? 0 });
  material.envMapIntensity = look.sky ?? 1;
  if (look.glow) {
    material.emissive = colorOf(look.tint);
    material.emissiveIntensity = look.glow;
  }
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

/**
 * Swaps the drawn texture for the photo scan once it has loaded. Until then, or if it never loads,
 * the drawn one stays, so the first view never waits for a download.
 */
function upgradeToScan(material: MeshStandardMaterial, scan: Scan, look: SurfaceLook): void {
  loadScan(scan).then((textures) => {
    if (!textures) return;
    const [r, g, b] = scan.lookTint ? look.tint.map((c) => Math.min(1, c * (scan.lookTint ?? 1))) : scan.tint ?? [1, 1, 1];
    material.map = scan.reliefOnly ? null : textures.map;
    material.normalMap = textures.normal;
    material.roughnessMap = textures.rough;
    material.bumpMap = null;
    // The roughness photo decides how glossy each spot is.
    material.roughness = 1;
    material.color.setRGB(r, g, b, SRGBColorSpace);
    material.needsUpdate = true;
  });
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
    wallExterior: { ...SURFACE_LOOKS.wallExterior, tint: findNamed(EXTERIOR_BY_STYLE, finishes.style) ?? SURFACE_LOOKS.wallExterior.tint },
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
    if (look.opacity !== undefined) {
      materials[surface] = glass(look);
      continue;
    }
    const material = standard(look);
    const scan = scanFor(surface, finishes.style);
    if (scan) upgradeToScan(material, scan, look);
    materials[surface] = material;
  }
  return materials;
}
