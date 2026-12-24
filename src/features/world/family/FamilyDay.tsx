import { useMemo } from "react";
import type { House } from "@/core/contracts";
import type { Collider } from "@/core/geometry";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { familyOf } from "./family";
import { FamilyMember } from "./FamilyMember";
import { whereAt } from "./routine";

interface Props { house: House; hour: number; colliders: Collider[]; materials: SurfaceMaterials }

/** The family going about an ordinary day in the house, following the time of day. */
export function FamilyDay({ house, hour, colliders, materials }: Props) {
  const family = useMemo(() => familyOf(house), [house]);
  const adults = family.filter((member) => member.role === "adult");
  return family.map((member) => {
    const { room, doing } = whereAt(house, member, hour, Math.max(0, adults.indexOf(member)));
    return <FamilyMember key={member.id} house={house} member={member} room={room} doing={doing} colliders={colliders} materials={materials} />;
  });
}

/** Cut the house above its top storey, so every room the family uses can be seen from above. */
export const familyCutHeight = (house: House, cutAboveFloor: number) =>
  Math.max(...house.rooms.map((room) => room.floor)) * house.storeyHeight + cutAboveFloor;
