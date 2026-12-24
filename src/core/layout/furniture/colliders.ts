import type { House } from "@/core/contracts";
import type { Collider } from "@/core/geometry";
import type { FurnitureItem } from "./space";

/** Furniture as solid boxes, so people walk round beds and sofas instead of through them. */
export function furnitureColliders(house: House, items: FurnitureItem[]): Collider[] {
  return items.map((item) => {
    const level = item.floor * house.storeyHeight;
    return { x0: item.x, y0: item.y, x1: item.x + item.w, y1: item.y + item.d, bottom: level, top: level + item.h };
  });
}
