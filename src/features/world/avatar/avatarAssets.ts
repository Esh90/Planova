import type { AnimationClip, Object3D } from "three";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type AvatarKind = "man-1" | "man-2" | "woman" | "elder-man";

/** Avatar files are not in git, so they load from a configurable host, falling back to this app. */
const DEFAULT_BASE = "/models/avatars";

export function avatarUrl(kind: AvatarKind): string {
  const base = (process.env.NEXT_PUBLIC_AVATAR_BASE_URL || DEFAULT_BASE).replace(/\/+$/, "");
  return `${base}/${kind}.glb`;
}

export interface AvatarAsset { scene: Object3D; clips: AnimationClip[] }

const cache = new Map<string, Promise<AvatarAsset | null>>();

/**
 * Loads an avatar once per page and shares it. Resolves to null if the file is missing or broken, so
 * the world shows a simple figure instead of failing.
 */
export function loadAvatar(kind: AvatarKind): Promise<AvatarAsset | null> {
  const url = avatarUrl(kind);
  const cached = cache.get(url);
  if (cached) return cached;
  const loading = new GLTFLoader().loadAsync(url)
    .then((gltf: GLTF): AvatarAsset => ({ scene: gltf.scene, clips: gltf.animations }))
    .catch((error: unknown) => {
      console.warn(`Avatar ${kind} could not load from ${url}; showing a simple figure.`, error);
      return null;
    });
  cache.set(url, loading);
  return loading;
}
