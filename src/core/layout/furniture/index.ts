import type { House } from "@/core/contracts";
import { extraKindOf } from "../program";
import { SPARE_ROOM, SPARE_SPACE } from "../stacks";
import { EXTRA_RULES, ROOM_RULES, dining } from "./rules";
import { type FurnitureItem, roomSpace } from "./space";

export type { FurnitureItem } from "./space";
export { FURNITURE, type FurnitureKind, TV_CABINET_HEIGHT } from "./catalog";
export { furnitureColliders } from "./colliders";

/** Furniture for every room, placed by rules so nothing blocks a doorway, the stair or a window. */
export function placeFurniture(house: House): FurnitureItem[] {
  return house.rooms.flatMap((room) => {
    // A stair landing is a terrace by type but indoors and narrow: it stays clear.
    if (room.id.startsWith("landing")) return [];
    // Spare space is left empty, so the family can see it is theirs to decide.
    if (room.label === SPARE_ROOM || room.label === SPARE_SPACE) return [];
    const kind = extraKindOf(room.id);
    const rule = room.id === "dining" ? dining : (kind && EXTRA_RULES[kind]) || ROOM_RULES[room.type];
    if (!rule) return [];
    const space = roomSpace(house, room);
    rule(space);
    return space.items;
  });
}
