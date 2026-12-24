import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import type { House } from "@/core/contracts";
import { DOOR_OPEN_ANGLE } from "../constants";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { doorLeaves } from "../mesh/openingLayout";
import { usePresence } from "./presence";

/** A door opens when someone comes this close to the doorway, in metres, and closes behind them. */
const OPEN_WITHIN = 1.7;
/** Someone more than this far above or below a door is on another floor. */
const SAME_FLOOR = 1.2;
/** How quickly a door swings, per second. */
const SWING_RATE = 4;

/**
 * Door leaves that stand open when you look from above, and when you walk the house stay shut
 * until you come near, then swing open and close again behind you.
 */
export function DoorLeaves({ house, materials }: { house: House; materials: SurfaceMaterials }) {
  const leaves = useMemo(() => doorLeaves(house), [house]);
  const presenceRef = usePresence();
  const groups = useRef<(Group | null)[]>([]);
  const angles = useRef<number[]>([]);

  useFrame((_, delta) => {
    const point = presenceRef.current.point;
    const ease = Math.min(1, delta * SWING_RATE);
    leaves.forEach((leaf, i) => {
      const near = point !== null && Math.abs(point[2] - leaf.level) < SAME_FLOOR
        && Math.hypot(point[0] - leaf.center[0], point[1] - leaf.center[1]) < OPEN_WITHIN;
      const target = point === null || near ? DOOR_OPEN_ANGLE : 0;
      const angle = angles.current[i] ?? target;
      angles.current[i] = angle + (target - angle) * ease;
      const group = groups.current[i];
      if (group) group.rotation.y = leaf.closedYaw + leaf.spin * angles.current[i];
    });
  });

  return leaves.map((leaf, i) => (
    <group key={leaf.id} ref={(group) => { groups.current[i] = group; }} position={leaf.hinge}
      rotation={[0, leaf.closedYaw + leaf.spin * DOOR_OPEN_ANGLE, 0]}>
      <mesh position={[leaf.size[0] / 2, leaf.size[1] / 2, 0]} material={materials.accent} castShadow>
        <boxGeometry args={leaf.size} />
      </mesh>
    </group>
  ));
}
