import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { type AnimationAction, AnimationMixer, type Group } from "three";
import type { House, Room, Vec3 } from "@/core/contracts";
import { type Collider, planToWorld } from "@/core/geometry";
import { SimpleFigure } from "../avatar/SimpleFigure";
import { type MeasuredPath, measurePath, pointAt } from "../avatar/pathMotion";
import { useAvatarModel } from "../avatar/useAvatarModel";
import type { SurfaceMaterials } from "../materials/createMaterials";
import type { Member } from "./family";
import { familyPath, spotIn } from "./familyPath";

/** Family members hurry a little, so a played day keeps up with the clock. */
const SPEED = 2.4;
const TURN_RATE = 8;
const CROSSFADE = 0.25;
const LABEL_HEIGHT = 2.05;

interface Props {
  house: House; member: Member; room: Room | null; doing: string; colliders: Collider[]; materials: SurfaceMaterials;
}

/** One member of the family, walking to where the hour takes them and waiting there. Out of the house, they vanish at the gate. */
export function FamilyMember({ house, member, room, doing, colliders, materials }: Props) {
  const model = useAvatarModel(member.kind);
  const group = useRef<Group>(null);
  const walk = useRef<{ path: MeasuredPath; distance: number; here: Vec3; yaw: number } | null>(null);
  const actions = useRef<{ mixer: AnimationMixer; idle?: AnimationAction; walk?: AnimationAction } | null>(null);

  // A new place for the hour: walk there from wherever they are now; the first time, just be there.
  useEffect(() => {
    const goal = spotIn(house, room, member.slot);
    const current = walk.current;
    if (!current) {
      walk.current = { path: measurePath([goal]), distance: 0, here: goal, yaw: 0 };
      return;
    }
    const path = familyPath(house, current.here, goal, colliders) ?? [goal];
    walk.current = { ...current, path: measurePath(path), distance: 0 };
  }, [house, room, member.slot, colliders]);

  useEffect(() => {
    if (typeof model === "string") return;
    const mixer = new AnimationMixer(model.scene);
    const find = (name: string) => model.clips.find((clip) => clip.name.toLowerCase().includes(name));
    const idleClip = find("idle");
    const walkClip = find("walk");
    const idle = idleClip ? mixer.clipAction(idleClip) : undefined;
    idle?.play();
    actions.current = { mixer, idle, walk: walkClip ? mixer.clipAction(walkClip) : undefined };
    return () => { mixer.stopAllAction(); mixer.uncacheRoot(model.scene); actions.current = null; };
  }, [model]);

  useFrame((_, delta) => {
    const state = walk.current;
    if (!state || !group.current) return;
    const walking = state.distance < state.path.total;
    state.distance = Math.min(state.path.total, state.distance + delta * SPEED);
    const { position, heading } = pointAt(state.path, state.distance);
    state.here = position;
    const target = Math.atan2(heading[0], -heading[1]);
    if (walking) state.yaw += Math.atan2(Math.sin(target - state.yaw), Math.cos(target - state.yaw)) * Math.min(1, delta * TURN_RATE);
    group.current.position.set(...planToWorld(position));
    group.current.rotation.y = state.yaw;
    // Out of the house: gone once they reach the street, back as soon as they set off home.
    group.current.visible = room !== null || walking;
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
      {/* Labels are page elements that ignore the figure's visibility, so they go when the person goes out. */}
      {room && (
        <Html position={[0, LABEL_HEIGHT, 0]} center zIndexRange={[20, 0]}>
          <div className="whitespace-nowrap rounded-full bg-navy-500/90 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
            {member.name}<span className="font-normal text-sand-100"> · {doing}</span>
          </div>
        </Html>
      )}
    </group>
  );
}
