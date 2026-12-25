import { useFrame } from "@react-three/fiber";
import { type ReactNode, type RefObject, useRef } from "react";
import type { Group } from "three";

/** Below this the house is hidden, so a flat sliver never flickers on the ground. */
const VISIBLE_FROM = 0.01;

/** Grows its children up out of the ground as `rise` goes from 0 to 1. */
export function Rise({ riseRef, children }: { riseRef: RefObject<number>; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (!group.current) return;
    group.current.visible = riseRef.current > VISIBLE_FROM;
    group.current.scale.y = Math.max(VISIBLE_FROM, riseRef.current);
  });
  return <group ref={group}>{children}</group>;
}
