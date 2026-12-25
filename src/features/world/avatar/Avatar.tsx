import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { type AnimationAction, AnimationMixer, type Group, Vector3 } from "three";
import type { House, Vec3 } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { usePresence } from "../smart/presence";
import type { AvatarKind } from "./avatarAssets";
import { measurePath, pointAt } from "./pathMotion";
import { roomAt } from "./route";
import { SimpleFigure } from "./SimpleFigure";
import { useAvatarModel } from "./useAvatarModel";

/** An unhurried indoor walking pace, in metres per second. */
const WALK_SPEED = 1.2;
/** Seconds spent standing at the end before walking the route again. */
const END_PAUSE = 2.5;
const CROSSFADE = 0.25;
const TURN_RATE = 8;
const LABEL_HEIGHT = 2.05;

/** Where the walker is now, shared with the follow camera. World coordinates. */
export interface WalkerState { position: Vector3; facing: Vector3; walking: boolean }

interface Props {
  house: House;
  kind: AvatarKind;
  path: Vec3[];
  label: string;
  materials: SurfaceMaterials;
  walkerRef: RefObject<WalkerState | null>;
  onRoom: (roomId: string | null) => void;
  onRestart: () => void;
}

/** A person walking a route through the house, then pausing, then walking it again. */
export function Avatar({ house, kind, path, label, materials, walkerRef, onRoom, onRestart }: Props) {
  const model = useAvatarModel(kind);
  const presenceRef = usePresence();
  const group = useRef<Group>(null);
  const route = useMemo(() => measurePath(path), [path]);
  const progress = useRef({ distance: 0, paused: 0, room: null as string | null, yaw: 0 });
  const actions = useRef<{ mixer: AnimationMixer; idle?: AnimationAction; walk?: AnimationAction } | null>(null);
  // The room they are in, named over their head, so the walk says where it is going.
  const [roomName, setRoomName] = useState<string | null>(null);

  const restartRef = useRef(onRestart);
  useEffect(() => { restartRef.current = onRestart; }, [onRestart]);
  useEffect(() => () => { presenceRef.current.point = null; }, [presenceRef]);
  // A new route starts the walk again from the beginning.
  useEffect(() => {
    progress.current = { distance: 0, paused: 0, room: null, yaw: 0 };
    restartRef.current();
  }, [route]);

  useEffect(() => {
    if (typeof model === "string") return;
    const mixer = new AnimationMixer(model.scene);
    const find = (name: string) => model.clips.find((clip) => clip.name.toLowerCase().includes(name));
    const idleClip = find("idle");
    const walkClip = find("walk");
    const idle = idleClip ? mixer.clipAction(idleClip) : undefined;
    const walk = walkClip ? mixer.clipAction(walkClip) : undefined;
    walk?.play();
    actions.current = { mixer, idle, walk };
    return () => { mixer.stopAllAction(); mixer.uncacheRoot(model.scene); actions.current = null; };
  }, [model]);

  useFrame((_, delta) => {
    const state = progress.current;
    const walking = state.distance < route.total;
    if (walking) {
      state.distance = Math.min(route.total, state.distance + delta * WALK_SPEED);
    } else if ((state.paused += delta) > END_PAUSE) {
      Object.assign(state, { distance: 0, paused: 0, room: null });
      onRestart();
    }
    const { position, heading } = pointAt(route, state.distance);
    const world = new Vector3(...planToWorld(position));
    const facing = new Vector3(...planToWorld([heading[0], heading[1], 0]));
    // Models face +z, so turn towards the walking direction, easing round corners.
    const target = Math.atan2(facing.x, facing.z);
    const turn = Math.atan2(Math.sin(target - state.yaw), Math.cos(target - state.yaw));
    state.yaw += turn * Math.min(1, delta * TURN_RATE);
    if (group.current) {
      group.current.position.copy(world);
      group.current.rotation.y = state.yaw;
    }
    walkerRef.current = { position: world, facing, walking };
    presenceRef.current.point = position;

    const room = roomAt(house, position);
    if (room !== state.room) {
      state.room = room;
      onRoom(room);
      setRoomName(house.rooms.find((r) => r.id === room)?.label ?? null);
    }

    const anim = actions.current;
    if (anim) {
      const [from, to] = walking ? [anim.idle, anim.walk] : [anim.walk, anim.idle];
      if (to && !to.isRunning()) {
        to.reset().play();
        if (from) to.crossFadeFrom(from, CROSSFADE, false);
      }
      anim.mixer.update(delta);
    }
  });

  return (
    <group ref={group}>
      {typeof model === "string" ? <SimpleFigure materials={materials} /> : <primitive object={model.scene} />}
      <Html position={[0, LABEL_HEIGHT, 0]} center zIndexRange={[20, 0]}>
        <div className="whitespace-nowrap rounded-full bg-navy-500 px-2.5 py-0.5 text-xs font-semibold text-white shadow">{label}{roomName ? ` · ${roomName}` : ""}</div>
      </Html>
    </group>
  );
}
