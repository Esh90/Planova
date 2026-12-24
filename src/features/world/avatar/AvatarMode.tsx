import { useRef } from "react";
import type { House } from "@/core/contracts";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { Avatar, type WalkerState } from "./Avatar";
import type { AvatarRoute } from "./route";
import { useFollowCamera } from "./useFollowCamera";

interface Props {
  house: House;
  route: AvatarRoute;
  materials: SurfaceMaterials;
  onRoom: (roomId: string | null) => void;
  onRestart: () => void;
}

/** One person walking a route, with the camera following behind. */
export function AvatarMode({ house, route, materials, onRoom, onRestart }: Props) {
  const walkerRef = useRef<WalkerState | null>(null);
  useFollowCamera(walkerRef);
  return (
    <Avatar house={house} kind={route.kind} path={route.path} label={route.label} materials={materials}
      walkerRef={walkerRef} onRoom={onRoom} onRestart={onRestart} />
  );
}
