import type { House, PatchOp, Room, RoomType } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, OUTDOOR_ROOM_TYPES, near } from "@/core/geometry";
import { applyPatch } from "./applyPatch";
import { MIN_ROOM, PREFERRED_DEPTH } from "./constants";

/**
 * Searches for a way to make a change the family asked for, trying every arrangement the plan's own
 * checks allow, so the assistant doesn't have to guess wall by wall. Pure: nothing is changed until a
 * found set of operations is applied.
 */
type Side = "front" | "back" | "left" | "right";
export interface Solution { ops: PatchOp[]; house: House }
export interface NoSolution { reason: string }

/** Walls pushed one behind another, at most (a change holds five operations, one kept for a split); and plans tried, at most, so a search stays quick. */
const LONGEST_CHAIN = 4;
const MOST_TRIES = 400;
const OPPOSITE: Record<Side, Side> = { front: "back", back: "front", left: "right", right: "left" };

/** Rooms on the far side of a room's edge, touching it along part of that wall. */
function beyond(house: House, room: Room, side: Side): Room[] {
  const alongX = side === "front" || side === "back";
  const line = side === "front" ? room.y : side === "back" ? room.y + room.d : side === "left" ? room.x : room.x + room.w;
  const [from, to] = alongX ? [room.x, room.x + room.w] : [room.y, room.y + room.d];
  return house.rooms.filter((r) => {
    if (r.id === room.id || r.floor !== room.floor) return false;
    const edge = side === "front" ? r.y + r.d : side === "back" ? r.y : side === "left" ? r.x + r.w : r.x;
    const [a, b] = alongX ? [r.x, r.x + r.w] : [r.y, r.y + r.d];
    return near(edge, line) && Math.min(b, to) - Math.max(a, from) > GEOMETRY_TOLERANCE;
  });
}

function attempt(house: House, ops: PatchOp[]): Solution | string {
  const result = applyPatch(house, { reason: "search", ops: ops as [PatchOp, ...PatchOp[]] });
  return result.ok ? { ops, house: result.value } : result.error.message;
}

/**
 * Grows a room by some metres towards one side. When the rooms there would get too small, the walls
 * behind them are pushed back too, one after another, so the space comes from whichever rooms can spare it.
 */
export function growRoom(house: House, roomId: string, side: Side, metres: number): Solution | NoSolution {
  return growBy(house, roomId, side, metres);
}

/** The most a room can grow towards a side, up to the metres asked, in steps of 10 cm; with how much it grew. */
export function growAsMuchAsFits(house: House, roomId: string, side: Side, metres: number): (Solution & { grew: number }) | NoSolution {
  const full = growBy(house, roomId, side, metres);
  if ("ops" in full) return { ...full, grew: metres };
  for (let less = Math.round(metres * 10) - 1; less >= 1; less--) {
    const found = growBy(house, roomId, side, less / 10);
    if ("ops" in found) return { ...found, grew: less / 10 };
  }
  return full;
}

function growBy(house: House, roomId: string, side: Side, metres: number): Solution | NoSolution {
  const room = house.rooms.find((r) => r.id === roomId);
  if (!room) return { reason: "That room does not exist." };
  let first = "";
  let tries = 0;
  // Each chain lists the rooms whose walls are pushed, nearest first; the farthest wall moves first.
  let chains: Room[][] = [[room]];
  for (let length = 1; length <= LONGEST_CHAIN && chains.length; length++) {
    const next: Room[][] = [];
    for (const chain of chains) {
      if (++tries > MOST_TRIES) break;
      const ops = [...chain].reverse().map((r): PatchOp => ({ op: "resizeRoom", roomId: r.id, side, delta: metres }));
      const found = attempt(house, ops);
      if (typeof found !== "string") return found;
      first ||= found;
      for (const behind of beyond(house, chain[chain.length - 1], side)) {
        if (!OUTDOOR_ROOM_TYPES.has(behind.type) || behind.type === "yard") next.push([...chain, behind]);
      }
    }
    chains = next;
  }
  return { reason: first || "There is no room on that side to grow into." };
}

interface NewRoom { type: RoomType; label: string; nextToId?: string; side?: Side }
/** Where the new room ended up, in words, so nobody is told it is somewhere it isn't. */
export interface Placed extends Solution { where: string }

/** Sizes to try for a strip, from the smallest the room may be to the size it would like. */
const stripSizes = (type: RoomType) => [...new Set([MIN_ROOM[type].side, PREFERRED_DEPTH[type] ?? MIN_ROOM[type].side, MIN_ROOM[type].side + 0.4])];
const SIDE_WORDS: Record<Side, string> = { back: "behind", front: "in front of", left: "to the left of", right: "to the right of" };

/**
 * Finds a place for a new room as close as possible to what was asked. Next to a given room, the side
 * asked for is tried first, then its other sides, then the floor above: a store there turned into it, a
 * strip off the neighbour on that side, or a strip off the room itself after growing it. Without a
 * given room, any store or roomy room on the ground floor will do, then upstairs.
 */
export function addRoomNear(house: House, wanted: NewRoom): Placed | NoSolution {
  const target = wanted.nextToId ? house.rooms.find((r) => r.id === wanted.nextToId) : undefined;
  if (wanted.nextToId && !target) return { reason: "That room does not exist." };
  const tries: { ops: PatchOp[]; where: string }[] = [];
  const split = (room: Room, side: Side, size: number): PatchOp => ({ op: "splitRoom", roomId: room.id, side, size, type: wanted.type, label: wanted.label });

  if (target) {
    const sides: Side[] = wanted.side ? [wanted.side, ...(["back", "right", "left", "front"] as Side[]).filter((s) => s !== wanted.side)] : ["back", "right", "left", "front"];
    for (const side of sides) {
      const where = `${SIDE_WORDS[side]} ${target.label}`;
      for (const neighbour of beyond(house, target, side)) {
        if (neighbour.type === "store") tries.push({ ops: [{ op: "changeRoom", roomId: neighbour.id, type: wanted.type, label: wanted.label }], where });
        if (OUTDOOR_ROOM_TYPES.has(neighbour.type) && neighbour.type !== "yard") continue;
        for (const size of stripSizes(wanted.type)) tries.push({ ops: [split(neighbour, OPPOSITE[side], size)], where });
      }
      for (const size of stripSizes(wanted.type)) {
        tries.push({ ops: [split(target, side, size)], where });
        const grown = growRoom(house, target.id, side, size);
        if ("ops" in grown) tries.push({ ops: [...grown.ops, split(target, side, size)], where });
      }
    }
    tries.push({ ops: [{ op: "addRoom", type: wanted.type, floor: target.floor + 1, label: wanted.label, overRoomId: target.id }], where: `upstairs, above ${target.label}` });
  } else {
    for (const store of house.rooms.filter((r) => r.type === "store")) {
      tries.push({ ops: [{ op: "changeRoom", roomId: store.id, type: wanted.type, label: wanted.label }], where: `in place of ${store.label}` });
    }
    const roomy = house.rooms.filter((r) => r.floor === 0 && !OUTDOOR_ROOM_TYPES.has(r.type) && r.type !== "stairs").sort((a, b) => b.w * b.d - a.w * a.d);
    for (const room of roomy) for (const side of ["back", "right", "left", "front"] as Side[]) for (const size of stripSizes(wanted.type)) {
      tries.push({ ops: [split(room, side, size)], where: `taken from ${room.label}` });
    }
    tries.push({ ops: [{ op: "addRoom", type: wanted.type, floor: 1, label: wanted.label }], where: "upstairs" });
  }

  let first = "";
  for (const { ops, where } of tries.slice(0, MOST_TRIES)) {
    const found = attempt(house, ops);
    if (typeof found !== "string") return { ...found, where };
    first ||= found;
  }
  return { reason: first || "There is no space for that room." };
}

/** What a change did to each room's size, in words the family can read. */
export function sizeChanges(before: House, after: House): string[] {
  const round = (m: number) => m.toFixed(1);
  return after.rooms.flatMap((room) => {
    const old = before.rooms.find((r) => r.id === room.id);
    if (!old) return [`${room.label} added, ${round(room.w)} × ${round(room.d)} m`];
    if (near(old.w, room.w) && near(old.d, room.d) && old.type === room.type && old.label === room.label) return [];
    if (old.label !== room.label || old.type !== room.type) return [`${old.label} is now ${room.label}`];
    return [`${room.label} ${round(old.w)} × ${round(old.d)} m → ${round(room.w)} × ${round(room.d)} m`];
  });
}
