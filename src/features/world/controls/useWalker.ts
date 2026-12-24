import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { PerspectiveCamera } from "three";
import type { House, Neighbour } from "@/core/contracts";
import { type Collider, buildColliders, floorHeightAt, planToWorld, rectCenter, resolveMove, streetStart } from "@/core/geometry";
import { CAMERA_FOV, EYE_HEIGHT } from "../constants";
import { startRoomId } from "../urlOptions";
import { type WalkInput, wantedMove } from "./walkInput";

/** Indoor field of view, wider than the overview so rooms don't feel cramped. */
const WALK_FOV = 65;
const WALK_SPEED = 1.4;
const RUN_SPEED = 3.2;
/** Radians per pixel of drag. Dragging moves the view like grabbing it: drag right to turn left. */
const LOOK_SPEED = 0.0035;
/** Turning with keys or buttons, in radians per second: a full turn in about four seconds. */
const TURN_SPEED = 1.6;
/** How quickly a one-off turn such as "turn around" plays out, per second. */
const SNAP_TURN_EASE = 6;
const MAX_PITCH = 1.35;
/** How quickly your eyes settle onto a new floor height, per second. */
const FEET_EASE = 10;
/** Never lag more than this below the floor when climbing, so the stair top never blocks you. */
const MAX_CLIMB_LAG = 0.08;
/** Long frames are cut so a pause never throws you through a wall. */
const MAX_FRAME = 0.05;

interface Walker { x: number; y: number; feet: number; yaw: number; pitch: number }

/** First-person movement with collisions. Starts in the street, facing the gate. */
export function useWalker(house: House, neighbours: Neighbour[], furniture: Collider[], inputRef: RefObject<WalkInput>): void {
  const get = useThree((state) => state.get);
  const colliders = useMemo(() => buildColliders(house, neighbours, furniture), [house, neighbours, furniture]);
  const houseRef = useRef(house);
  const walker = useRef<Walker | null>(null);

  useEffect(() => { houseRef.current = house; }, [house]);

  useEffect(() => {
    const { camera } = get();
    const plan = houseRef.current;
    const room = plan.rooms.find((r) => r.id === startRoomId());
    const [x, y, feet] = room ? [...rectCenter(room), room.floor * plan.storeyHeight] : streetStart(plan);
    walker.current = { x, y, feet, yaw: 0, pitch: 0 };
    camera.rotation.order = "YXZ";
    if (camera instanceof PerspectiveCamera) {
      camera.fov = WALK_FOV;
      camera.updateProjectionMatrix();
    }
    return () => {
      if (camera instanceof PerspectiveCamera) {
        camera.fov = CAMERA_FOV;
        camera.updateProjectionMatrix();
      }
    };
  }, [get]);

  useFrame(({ camera }, delta) => {
    const w = walker.current;
    const input = inputRef.current;
    if (!w) return;
    const dt = Math.min(delta, MAX_FRAME);
    w.yaw += input.look[0] * LOOK_SPEED;
    w.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, w.pitch + input.look[1] * LOOK_SPEED));
    input.look = [0, 0];

    const { right, forward, turn, running } = wantedMove(input);
    // Positive yaw turns left: keys and buttons turn steadily, a one-off turn eases in.
    w.yaw += turn * TURN_SPEED * dt;
    const snap = input.pendingTurn * Math.min(1, dt * SNAP_TURN_EASE);
    w.yaw += snap;
    input.pendingTurn = Math.abs(input.pendingTurn - snap) < 0.001 ? 0 : input.pendingTurn - snap;
    const step = (running ? RUN_SPEED : WALK_SPEED) * dt;
    // Camera yaw 0 looks along plan +y; plan right is then +x.
    const [fx, fy] = [-Math.sin(w.yaw), Math.cos(w.yaw)];
    const [rx, ry] = [Math.cos(w.yaw), Math.sin(w.yaw)];
    const target: [number, number] = [w.x + (fx * forward + rx * right) * step, w.y + (fy * forward + ry * right) * step];
    [w.x, w.y] = resolveMove(colliders, target, w.feet);

    const floor = floorHeightAt(houseRef.current, [w.x, w.y], w.feet);
    const eased = w.feet + (floor - w.feet) * Math.min(1, dt * FEET_EASE);
    w.feet = floor > w.feet ? Math.max(eased, floor - MAX_CLIMB_LAG) : eased;

    camera.position.set(...planToWorld([w.x, w.y, w.feet + EYE_HEIGHT]));
    camera.rotation.set(w.pitch, w.yaw, 0, "YXZ");
  });
}
