import { useEffect, useState } from "react";
import type { AnimationClip, Object3D } from "three";
import { Mesh } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { type AvatarKind, loadAvatar } from "./avatarAssets";

export type AvatarModel = { scene: Object3D; clips: AnimationClip[] } | "missing" | "loading";

/** This avatar's own copy of the shared model, so several can walk at once with their own poses. */
export function useAvatarModel(kind: AvatarKind): AvatarModel {
  const [model, setModel] = useState<{ kind: AvatarKind; value: AvatarModel } | null>(null);
  useEffect(() => {
    let cancelled = false;
    loadAvatar(kind).then((asset) => {
      if (cancelled) return;
      if (!asset) {
        setModel({ kind, value: "missing" });
        return;
      }
      const scene = clone(asset.scene);
      scene.traverse((node) => {
        if (node instanceof Mesh) {
          node.castShadow = true;
          // Skinned meshes move away from their bind-pose bounds, so culling would make them vanish.
          node.frustumCulled = false;
        }
      });
      setModel({ kind, value: { scene, clips: asset.clips } });
    });
    return () => { cancelled = true; };
  }, [kind]);
  return model && model.kind === kind ? model.value : "loading";
}
