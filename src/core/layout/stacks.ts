import type { Room, RoomType } from "@/core/contracts";
import { MAX_DEPTH, MIN_ROOM, PREFERRED_DEPTH, PRIVACY } from "./constants";

/** Names for space left over: a room big enough to use, and a narrow strip. */
export const SPARE_ROOM = "Spare room";
export const SPARE_SPACE = "Spare space";

/** A room waiting for a place in a column of rooms stacked front to back. */
export interface StackItem { id: string; type: RoomType; label: string; ownerName?: string }

const STEP = 0.05;
const snap = (value: number) => Math.round(value / STEP) * STEP;

const minDepth = (item: StackItem, width: number) => Math.max(MIN_ROOM[item.type].side, MIN_ROOM[item.type].area / width);
const preferred = (item: StackItem, width: number) => Math.max(minDepth(item, width), PREFERRED_DEPTH[item.type] ?? 0);
const maxDepth = (item: StackItem, width: number) => Math.max(preferred(item, width), MAX_DEPTH[item.type] ?? Infinity);

/** Smallest total depth these rooms need in a column this wide, or Infinity if too narrow for one. */
export function stackMinimum(items: StackItem[], width: number): number {
  if (items.some((item) => width < MIN_ROOM[item.type].side)) return Infinity;
  return items.reduce((sum, item) => sum + minDepth(item, width), 0);
}

/**
 * When the rooms can't use all the depth, the rest is left as an empty spare room, so no room grows
 * absurdly long. Nothing is put in it the family didn't ask for; they are offered what it could become.
 */
export function withFiller(items: StackItem[], width: number, available: number, column: string, floor: number): StackItem[] {
  const room = available - items.reduce((sum, item) => sum + maxDepth(item, width), 0);
  const lounge: StackItem = { id: `lounge-${column}-${floor}`, type: "room", label: SPARE_ROOM };
  const store: StackItem = { id: `store-${column}-${floor}`, type: "store", label: SPARE_SPACE };
  if (room >= minDepth(lounge, width) && width >= MIN_ROOM.room.side) return [...items, lounge];
  if (room >= minDepth(store, width)) return [...items, store];
  return items;
}

/**
 * Depths that fill `available` exactly: every room gets its minimum, smaller rooms grow to their
 * preferred depth, then bedrooms share what is left. Null if they don't fit.
 */
export function stackDepths(items: StackItem[], width: number, available: number): number[] | null {
  if (items.length === 0 || stackMinimum(items, width) > available) return null;
  const depths = items.map((item) => snap(minDepth(item, width) + STEP / 2));
  let spare = available - depths.reduce((a, b) => a + b, 0);
  const grow = (i: number, limit: number) => {
    const amount = Math.max(0, Math.min(spare, snap(limit) - depths[i]));
    depths[i] += amount;
    spare -= amount;
  };
  const bedroomsLast = items.map((_, i) => i).sort((a, b) => Number(items[a].type === "bedroom") - Number(items[b].type === "bedroom"));
  bedroomsLast.forEach((i) => grow(i, preferred(items[i], width)));
  const bedrooms = bedroomsLast.filter((i) => items[i].type === "bedroom");
  if (bedrooms.length > 0) {
    const share = snap(spare / bedrooms.length);
    bedrooms.forEach((i) => grow(i, Math.min(maxDepth(items[i], width), depths[i] + share)));
  }
  [...bedroomsLast].reverse().forEach((i) => grow(i, maxDepth(items[i], width)));
  // Whatever is left, including rounding, goes to the last room so the column ends exactly.
  depths[depths.length - 1] += available - depths.reduce((a, b) => a + b, 0);
  return depths;
}

/** Turns a column of items into rooms, front to back. */
export function placeStack(items: StackItem[], depths: number[], x: number, w: number, y: number, floor: number): Room[] {
  let cursor = y;
  return items.map((item, i) => {
    const room: Room = {
      id: item.id, type: item.type, label: item.label, floor, x, y: cursor, w, d: depths[i], privacy: PRIVACY[item.type],
      ...(item.ownerName ? { ownerName: item.ownerName } : {}),
    };
    cursor += depths[i];
    return room;
  });
}
