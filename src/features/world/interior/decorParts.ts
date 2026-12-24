import type { House, Room } from "@/core/contracts";
import { SLAB_THICKNESS, WALL_THICKNESS, near, planToWorld, rectCenter } from "@/core/geometry";
import type { FurnitureItem } from "@/core/layout/furniture";
import type { FacadeBox } from "../facade/facadeParts";
import { planBox } from "../mesh/quadBuffer";

/** Interior detail sizes in metres, our own design choices. */
const COVE = { drop: 0.2, band: 0.45, strip: 0.03 };
const SLAT = { pitch: 0.075, width: 0.045, depth: 0.04, maxWidth: 3.2, margin: 0.6 };
const ART = { width: 0.95, height: 0.7, centre: 1.75, standOff: 0.03 };
/** The rug sits just above the floor finish, which itself sits a little above the slab. */
const RUG = { width: 2.3, depth: 1.6, lift: 0.032 };
/** Rooms that get a false ceiling with a glowing cove, a fan and a feature wall. */
const LIVING: ReadonlySet<Room["type"]> = new Set(["lounge", "guestLounge", "bedroom"]);
const FEATURE_PIECES = new Set(["sofa", "loveseat", "doubleBed", "singleBed"]);

const box = (surface: FacadeBox["surface"], x0: number, y0: number, x1: number, y1: number, z0: number, z1: number): FacadeBox => {
  const [min, max] = planBox(x0, y0, x1, y1, z0, z1);
  return { surface, min, max };
};

const ceilingOf = (house: House, room: Room) => (room.floor + 1) * house.storeyHeight - SLAB_THICKNESS;
const livingRooms = (house: House) => house.rooms.filter((r) => LIVING.has(r.type) && Math.min(r.w, r.d) >= 2.7);

/** A dropped band round the ceiling edge with a warm LED strip along its inner lip. */
export function coveCeilings(house: House): FacadeBox[] {
  return livingRooms(house).flatMap((room) => {
    const top = ceilingOf(house, room);
    const [z0, z1] = [top - COVE.drop, top];
    const h = WALL_THICKNESS / 2;
    const [x0, y0, x1, y1] = [room.x + h, room.y + h, room.x + room.w - h, room.y + room.d - h];
    const b = COVE.band;
    const s = COVE.strip;
    return [
      box("ceiling", x0, y0, x1, y0 + b, z0, z1), box("ceiling", x0, y1 - b, x1, y1, z0, z1),
      box("ceiling", x0, y0 + b, x0 + b, y1 - b, z0, z1), box("ceiling", x1 - b, y0 + b, x1, y1 - b, z0, z1),
      box("cove", x0 + b, y0 + b - s, x1 - b, y0 + b, z1 - 0.05, z1 - 0.02), box("cove", x0 + b, y1 - b, x1 - b, y1 - b + s, z1 - 0.05, z1 - 0.02),
      box("cove", x0 + b - s, y0 + b, x0 + b, y1 - b, z1 - 0.05, z1 - 0.02), box("cove", x1 - b, y0 + b, x1 - b + s, y1 - b, z1 - 0.05, z1 - 0.02),
    ];
  });
}

/** The wall a sofa or bed stands against: its line, which way the room is, and its extent along the wall. */
function backWall(house: House, item: FurnitureItem) {
  const room = house.rooms.find((r) => r.id === item.roomId)!;
  const h = WALL_THICKNESS / 2;
  switch (item.facing) {
    case "front": return { axis: "x" as const, face: room.y + room.d - h, inward: -1, from: item.x, to: item.x + item.w, room };
    case "back": return { axis: "x" as const, face: room.y + h, inward: 1, from: item.x, to: item.x + item.w, room };
    case "left": return { axis: "y" as const, face: room.x + room.w - h, inward: -1, from: item.y, to: item.y + item.d, room };
    case "right": return { axis: "y" as const, face: room.x + h, inward: 1, from: item.y, to: item.y + item.d, room };
  }
}

/** Vertical wood slats on the wall behind each sofa and bed, unless a door or window is in the way. */
export function featureWalls(house: House, items: FurnitureItem[]): FacadeBox[] {
  return items.filter((item) => FEATURE_PIECES.has(item.kind)).flatMap((item) => {
    const wall = backWall(house, item);
    const roomStart = wall.axis === "x" ? wall.room.x : wall.room.y;
    const roomEnd = roomStart + (wall.axis === "x" ? wall.room.w : wall.room.d);
    const centre = (wall.from + wall.to) / 2;
    const half = Math.min(SLAT.maxWidth, wall.to - wall.from + SLAT.margin * 2) / 2;
    const [from, to] = [Math.max(roomStart + 0.2, centre - half), Math.min(roomEnd - 0.2, centre + half)];
    const blocked = house.openings.some((o) => o.floor === wall.room.floor && o.axis === wall.axis
      && near(o.axis === "x" ? o.center[1] : o.center[0], wall.face - (wall.inward * WALL_THICKNESS) / 2)
      && Math.abs((o.axis === "x" ? o.center[0] : o.center[1]) - (from + to) / 2) < o.width / 2 + (to - from) / 2);
    if (blocked) return [];
    const top = ceilingOf(house, wall.room) - COVE.drop;
    const base = wall.room.floor * house.storeyHeight;
    const [d0, d1] = [wall.face + wall.inward * 0.004, wall.face + wall.inward * (0.004 + SLAT.depth)];
    const parts: FacadeBox[] = [];
    for (let a = from; a + SLAT.width <= to; a += SLAT.pitch) {
      parts.push(wall.axis === "x"
        ? box("teak", a, Math.min(d0, d1), a + SLAT.width, Math.max(d0, d1), base, top)
        : box("teak", Math.min(d0, d1), a, Math.max(d0, d1), a + SLAT.width, base, top));
    }
    return parts;
  });
}

/** Where a framed picture hangs above each sofa: centre in world space and the wall's turn. */
export function artSpots(house: House, items: FurnitureItem[]): { id: string; position: [number, number, number]; rotationY: number }[] {
  return items.filter((item) => item.kind === "sofa" || item.kind === "loveseat").map((item) => {
    const wall = backWall(house, item);
    const along = (wall.from + wall.to) / 2;
    const off = wall.face + wall.inward * (SLAT.depth + ART.standOff);
    const z = wall.room.floor * house.storeyHeight + ART.centre;
    const position = wall.axis === "x" ? planToWorld([along, off, z]) : planToWorld([off, along, z]);
    // Pictures face into the room: their front (+z) turned towards the room's side of the wall.
    const rotationY = wall.axis === "x" ? (wall.inward > 0 ? Math.PI : 0) : (wall.inward > 0 ? Math.PI / 2 : -Math.PI / 2);
    return { id: item.id, position, rotationY };
  });
}

export const ART_SIZE = ART;

/** A rug under each coffee table, a little larger than the seating group's middle. */
export function rugSpots(house: House, items: FurnitureItem[]): { id: string; position: [number, number, number]; size: [number, number] }[] {
  return items.filter((item) => item.kind === "coffeeTable").map((item) => {
    const sideways = item.facing === "left" || item.facing === "right";
    const [cx, cy] = rectCenter(item);
    return {
      id: item.id, position: planToWorld([cx, cy, item.floor * house.storeyHeight + RUG.lift]),
      size: sideways ? [RUG.depth, RUG.width] : [RUG.width, RUG.depth],
    };
  });
}

/** Where ceiling fans hang: the middle of each living room's ceiling. */
export function fanSpots(house: House): { id: string; floor: number; position: [number, number, number] }[] {
  return livingRooms(house).map((room) => ({
    id: room.id, floor: room.floor, position: planToWorld([...rectCenter(room), ceilingOf(house, room)]),
  }));
}
