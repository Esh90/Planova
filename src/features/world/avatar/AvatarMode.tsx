import { useMemo, useRef } from "react";
import type { House, Neighbour } from "@/core/contracts";
import { type Collider, buildColliders, planRoute } from "@/core/geometry";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { Avatar, type WalkerState } from "./Avatar";
import type { AvatarRoute } from "./route";
import { useFollowCamera } from "./useFollowCamera";

interface Props {
  house: House;
  route: AvatarRoute;
  neighbours: Neighbour[];
  furniture: Collider[];
  materials: SurfaceMaterials;
  onRoom: (roomId: string | null) => void;
  onRestart: () => void;
}

/** One person walking a route, with the camera following behind. */
export function AvatarMode({ house, route, neighbours, furniture, materials, onRoom, onRestart }: Props) {
  const walkerRef = useRef<WalkerState | null>(null);
  // The test route goes through doorways; between them the walker steps round furniture.
  const path = useMemo(() => planRoute(house, route.path, buildColliders(house, neighbours, furniture)), [house, route, neighbours, furniture]);
  useFollowCamera(walkerRef);
  return (
    <Avatar house={house} kind={route.kind} path={path} label={route.label} materials={materials}
      walkerRef={walkerRef} onRoom={onRoom} onRestart={onRestart} />
  );
}
