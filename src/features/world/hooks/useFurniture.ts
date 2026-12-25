import { useMemo } from "react";
import type { House } from "@/core/contracts";
import type { Collider } from "@/core/geometry";
import { type FurnitureItem, furnitureColliders, placeFurniture } from "@/core/layout/furniture";

/** The house's furniture, and the same pieces as solids to walk round. Recomputed only when the plan changes. */
export function useFurniture(house: House): { items: FurnitureItem[]; colliders: Collider[] } {
  const { rooms, openings, storeyHeight } = house;
  return useMemo(() => {
    const plan = { ...house, rooms, openings, storeyHeight };
    const items = placeFurniture(plan);
    return { items, colliders: furnitureColliders(plan, items) };
    // Only the plan's shape matters, not its finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, openings, storeyHeight]);
}
