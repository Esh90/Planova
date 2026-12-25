import type { Opening, Room } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, OUTSIDE, type Interval, sharedWall } from "@/core/geometry";
import { DOOR_CORNER_GAP, DOOR_HEAD, WINDOW_HEAD, WINDOW_MAX, WINDOW_SILL } from "./constants";

/** Narrower than this, a window is not worth having. */
const WINDOW_MIN = 0.6;

export type SideName = "front" | "back" | "left" | "right";

/** Where along a usable stretch of wall an opening goes. */
export type Placement = "start" | "middle" | "end";

function position(from: number, to: number, width: number, placement: Placement): number | null {
  const low = from + DOOR_CORNER_GAP + width / 2;
  const high = to - DOOR_CORNER_GAP - width / 2;
  if (high < low - GEOMETRY_TOLERANCE) return null;
  return placement === "start" ? low : placement === "end" ? high : (low + high) / 2;
}

/** A door or open passage in the wall two rooms share. `served` is the room the door belongs to. */
export function doorBetween(
  id: string, from: Room, served: Room, width: number,
  { kind = "door", placement = "middle", within }: { kind?: Opening["kind"]; placement?: Placement; within?: Interval } = {},
): Opening | null {
  const wall = sharedWall(from, served);
  if (!wall) return null;
  const start = Math.max(wall.from, within?.from ?? -Infinity);
  const end = Math.min(wall.to, within?.to ?? Infinity);
  const along = position(start, end, width, placement);
  if (along === null) return null;
  return {
    id, kind, between: [from.id, served.id], floor: from.floor, width, axis: wall.axis,
    center: wall.axis === "x" ? [along, wall.at] : [wall.at, along], sill: 0, head: DOOR_HEAD, screen: "none",
  };
}

/** The line and extent of one side of a room. */
export function sideOf(room: Room, side: SideName): { axis: "x" | "y"; at: number; from: number; to: number } {
  switch (side) {
    case "front": return { axis: "x", at: room.y, from: room.x, to: room.x + room.w };
    case "back": return { axis: "x", at: room.y + room.d, from: room.x, to: room.x + room.w };
    case "left": return { axis: "y", at: room.x, from: room.y, to: room.y + room.d };
    case "right": return { axis: "y", at: room.x + room.w, from: room.y, to: room.y + room.d };
  }
}

/** The widest stretch of a side not taken by `avoid`. */
function widestGap(from: number, to: number, avoid: Interval[]): Interval {
  const cuts = [...avoid].sort((a, b) => a.from - b.from);
  let best: Interval = { from, to: from };
  let cursor = from;
  for (const cut of [...cuts, { from: to, to }]) {
    if (cut.from - cursor > best.to - best.from) best = { from: cursor, to: Math.min(cut.from, to) };
    cursor = Math.max(cursor, cut.to);
  }
  return best;
}

/** An opening on a room's outer side: a window, or a door to the outside. */
export function outsideOpening(
  id: string, room: Room, side: SideName, kind: Opening["kind"], width: number,
  { placement = "middle", avoid = [] }: { placement?: Placement; avoid?: Interval[] } = {},
): Opening | null {
  const edge = sideOf(room, side);
  const gap = widestGap(edge.from, edge.to, avoid);
  const fitted = kind === "window" ? Math.min(width, gap.to - gap.from - DOOR_CORNER_GAP * 2) : width;
  const along = position(gap.from, gap.to, fitted, placement);
  if (along === null || fitted <= 0 || (kind === "window" && fitted < WINDOW_MIN)) return null;
  return {
    id, kind, between: [OUTSIDE, room.id], floor: room.floor, width: fitted, axis: edge.axis,
    center: edge.axis === "x" ? [along, edge.at] : [edge.at, along],
    sill: kind === "window" ? WINDOW_SILL : 0, head: kind === "window" ? WINDOW_HEAD : DOOR_HEAD, screen: "none",
  };
}

export const windowOn = (id: string, room: Room, side: SideName, avoid: Interval[] = []) =>
  outsideOpening(id, room, side, "window", WINDOW_MAX, { avoid });
