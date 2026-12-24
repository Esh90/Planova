import type { Rect } from "@/core/geometry";
import { FURNITURE, type FurnitureKind } from "./catalog";
import { type FurnitureItem, type RoomSpace, type Wall, fits, footprintSize } from "./space";

const OPPOSITE: Record<Wall, Wall> = { front: "back", back: "front", left: "right", right: "left" };
/** Spots along a wall to try, as fractions of the free length: centred first, then nearer the ends. */
const ALONG = [0.5, 0.2, 0.8, 0.35, 0.65, 0, 1];
/** Spots for corner pieces such as big plants: the ends first. */
export const CORNERS = [0, 1, 0.1, 0.9];

export const opposite = (wall: Wall) => OPPOSITE[wall];

/** Walls from best to worst for a large piece: no doors, then no windows, then the longest. */
export function wallsByPreference(space: RoomSpace): Wall[] {
  const length = (wall: Wall) => (wall === "front" || wall === "back" ? space.inner.w : space.inner.d);
  const score = (wall: Wall) => (space.doorWalls.has(wall) ? 100 : 0) + (space.windowWalls.has(wall) ? 10 : 0) - length(wall);
  return (["back", "left", "right", "front"] as Wall[]).sort((a, b) => score(a) - score(b));
}

function add(space: RoomSpace, kind: FurnitureKind, rect: Rect, facing: Wall): FurnitureItem {
  const item: FurnitureItem = {
    ...rect, id: `${space.room.id}-${kind}-${space.items.length + 1}`, kind, roomId: space.room.id,
    floor: space.room.floor, h: FURNITURE[kind].h, facing,
  };
  space.items.push(item);
  return item;
}

/** Tries a footprint and keeps it if it fits. */
export function tryPlace(space: RoomSpace, kind: FurnitureKind, rect: Rect, facing: Wall): FurnitureItem | null {
  return fits(space, rect, FURNITURE[kind].h) ? add(space, kind, rect, facing) : null;
}

/** Puts a piece with its back to a wall, trying spots along it. `width` overrides the catalogue width. */
export function againstWall(space: RoomSpace, kind: FurnitureKind, wall: Wall, width?: number, spots = ALONG): FurnitureItem | null {
  const facing = opposite(wall);
  const { w, d } = footprintSize(kind, facing, width);
  const { x, y, w: iw, d: id } = space.inner;
  for (const t of spots) {
    const rect = wall === "front" || wall === "back"
      ? { x: x + (iw - w) * t, y: wall === "front" ? y : y + id - d, w, d }
      : { x: wall === "left" ? x : x + iw - w, y: y + (id - d) * t, w, d };
    const placed = tryPlace(space, kind, rect, facing);
    if (placed) return placed;
  }
  return null;
}

/** The first wall, in order, that takes the piece. */
export function againstAnyWall(space: RoomSpace, kind: FurnitureKind, walls: Wall[], width?: number, spots = ALONG): FurnitureItem | null {
  for (const wall of walls) {
    const placed = againstWall(space, kind, wall, width, spots);
    if (placed) return placed;
  }
  return null;
}

/** A piece beside another, against the same wall, on its left or right. */
export function beside(space: RoomSpace, kind: FurnitureKind, anchor: FurnitureItem, side: -1 | 1): FurnitureItem | null {
  const { w, d } = footprintSize(kind, anchor.facing);
  const gap = 0.05;
  const alongX = anchor.facing === "front" || anchor.facing === "back";
  const rect = alongX
    ? { x: side < 0 ? anchor.x - w - gap : anchor.x + anchor.w + gap, y: anchor.facing === "front" ? anchor.y + anchor.d - d : anchor.y, w, d }
    : { x: anchor.facing === "left" ? anchor.x + anchor.w - w : anchor.x, y: side < 0 ? anchor.y - d - gap : anchor.y + anchor.d + gap, w, d };
  return tryPlace(space, kind, rect, anchor.facing);
}

/** A piece in front of another, facing it or facing the same way, `distance` metres away. */
export function inFront(space: RoomSpace, kind: FurnitureKind, anchor: FurnitureItem, distance: number, faceBack: boolean): FurnitureItem | null {
  const facing = faceBack ? opposite(anchor.facing) : anchor.facing;
  const { w, d } = footprintSize(kind, facing);
  const [cx, cy] = [anchor.x + anchor.w / 2, anchor.y + anchor.d / 2];
  const rect = (() => {
    switch (anchor.facing) {
      case "front": return { x: cx - w / 2, y: anchor.y - distance - d, w, d };
      case "back": return { x: cx - w / 2, y: anchor.y + anchor.d + distance, w, d };
      case "left": return { x: anchor.x - distance - w, y: cy - d / 2, w, d };
      case "right": return { x: anchor.x + anchor.w + distance, y: cy - d / 2, w, d };
    }
  })();
  return tryPlace(space, kind, rect, facing);
}
