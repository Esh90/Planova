import type { House } from "@/core/contracts";
import { ROOM_RULES } from "./rules";
import { type FurnitureItem, roomSpace } from "./space";

export type { FurnitureItem } from "./space";
export { FURNITURE, type FurnitureKind, TV_CABINET_HEIGHT } from "./catalog";
export { furnitureColliders } from "./colliders";

/** Furniture for every room, placed by rules so nothing blocks a doorway, the stair or a window. */
export function placeFurniture(house: House): FurnitureItem[] {
  return house.rooms.flatMap((room) => {
    const rule = ROOM_RULES[room.type];
    if (!rule) return [];
    const space = roomSpace(house, room);
    rule(space);
    return space.items;
  });
}
