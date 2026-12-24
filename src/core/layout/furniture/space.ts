import type { House, Opening, Room } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, type Rect, WALL_THICKNESS, near, overlapArea, stairFlights } from "@/core/geometry";
import { DOOR_CLEARANCE_DEPTH, DOOR_CLEARANCE_SIDE, FURNITURE, FURNITURE_GAP, type FurnitureKind, WINDOW_CLEARANCE_DEPTH, WINDOW_SAFE_HEIGHT } from "./catalog";

export type Wall = "front" | "back" | "left" | "right";

/** A placed piece. x, y, w, d are its plan footprint; `facing` is the plan direction its front looks. */
export interface FurnitureItem extends Rect {
  id: string;
  kind: FurnitureKind;
  roomId: string;
  floor: number;
  h: number;
  facing: Wall;
}

/** Everything placement needs to know about one room: free floor, and what must stay clear. */
export interface RoomSpace {
  room: Room;
  inner: Rect;
  doorZones: Rect[];
  windowZones: Rect[];
  /** Walls with a door or passage in them, which big pieces avoid. */
  doorWalls: Set<Wall>;
  windowWalls: Set<Wall>;
  items: FurnitureItem[];
}

/** Space kept in front of the stair, so you can step onto it from the side. */
const STAIR_APPROACH = 0.6;
const STAIR_HOLE_MARGIN = 0.3;

/** Which of the room's walls an opening sits in, if any. */
export function wallOf(room: Room, opening: Opening): Wall | null {
  const [cx, cy] = opening.center;
  if (opening.axis === "x") return near(cy, room.y) ? "front" : near(cy, room.y + room.d) ? "back" : null;
  return near(cx, room.x) ? "left" : near(cx, room.x + room.w) ? "right" : null;
}

/** A strip in front of an opening, reaching `depth` into the room. */
export function zoneInFront(room: Room, opening: Opening, wall: Wall, depth: number, side: number): Rect {
  const along = opening.axis === "x" ? opening.center[0] : opening.center[1];
  const [from, to] = [along - opening.width / 2 - side, along + opening.width / 2 + side];
  switch (wall) {
    case "front": return { x: from, y: room.y, w: to - from, d: depth };
    case "back": return { x: from, y: room.y + room.d - depth, w: to - from, d: depth };
    case "left": return { x: room.x, y: from, w: depth, d: to - from };
    case "right": return { x: room.x + room.w - depth, y: from, w: depth, d: to - from };
  }
}

export function roomSpace(house: House, room: Room): RoomSpace {
  const inset = WALL_THICKNESS / 2 + FURNITURE_GAP;
  const inner = { x: room.x + inset, y: room.y + inset, w: room.w - inset * 2, d: room.d - inset * 2 };
  const space: RoomSpace = { room, inner, doorZones: [], windowZones: [], doorWalls: new Set(), windowWalls: new Set(), items: [] };
  for (const opening of house.openings.filter((o) => o.floor === room.floor && o.between.includes(room.id))) {
    const wall = wallOf(room, opening);
    if (!wall) continue;
    if (opening.kind === "window") {
      space.windowWalls.add(wall);
      space.windowZones.push(zoneInFront(room, opening, wall, WINDOW_CLEARANCE_DEPTH, 0));
    } else {
      space.doorWalls.add(wall);
      space.doorZones.push(zoneInFront(room, opening, wall, DOOR_CLEARANCE_DEPTH, DOOR_CLEARANCE_SIDE));
    }
  }
  for (const stair of stairFlights(house)) {
    if (stair.floor === room.floor) {
      space.doorZones.push({ x: stair.x - STAIR_APPROACH, y: stair.y - STAIR_APPROACH, w: stair.w + STAIR_APPROACH, d: stair.d + STAIR_APPROACH });
    }
    if (stair.floor + 1 === room.floor) {
      const m = STAIR_HOLE_MARGIN;
      space.doorZones.push({ x: stair.x - m, y: stair.y - m, w: stair.w + m * 2, d: stair.d + m * 2 });
    }
  }
  return space;
}

/** True when a piece of this footprint and height can stand here without blocking anything. */
export function fits(space: RoomSpace, rect: Rect, height: number): boolean {
  const { inner } = space;
  const inside = rect.x >= inner.x - GEOMETRY_TOLERANCE && rect.y >= inner.y - GEOMETRY_TOLERANCE
    && rect.x + rect.w <= inner.x + inner.w + GEOMETRY_TOLERANCE && rect.y + rect.d <= inner.y + inner.d + GEOMETRY_TOLERANCE;
  if (!inside) return false;
  const grown = { x: rect.x - FURNITURE_GAP, y: rect.y - FURNITURE_GAP, w: rect.w + FURNITURE_GAP * 2, d: rect.d + FURNITURE_GAP * 2 };
  const clear = (zones: Rect[]) => zones.every((zone) => overlapArea(rect, zone) < GEOMETRY_TOLERANCE);
  return clear(space.doorZones) && (height <= WINDOW_SAFE_HEIGHT || clear(space.windowZones))
    && space.items.every((item) => overlapArea(grown, item) < GEOMETRY_TOLERANCE);
}

/** Plan footprint of a piece whose front faces this way. Sideways pieces swap width and depth. */
export function footprintSize(kind: FurnitureKind, facing: Wall, width?: number): { w: number; d: number } {
  const size = FURNITURE[kind];
  const w = width ?? size.w;
  return facing === "front" || facing === "back" ? { w, d: size.d } : { w: size.d, d: w };
}
