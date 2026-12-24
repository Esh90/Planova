import type { House, Opening, PatchOp, Room } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, near } from "@/core/geometry";
import { refitOpenings } from "./refitOpenings";
import { type OpResult, done, fail } from "./result";

type Side = Extract<PatchOp, { op: "resizeRoom" }>["side"];

/** The edge on that side: its line, its extent, and which way "outwards" is along its axis. */
function edge(room: Room, side: Side) {
  const alongX = side === "front" || side === "back";
  const line = side === "front" ? room.y : side === "back" ? room.y + room.d : side === "left" ? room.x : room.x + room.w;
  const from = alongX ? room.x : room.y;
  const to = alongX ? room.x + room.w : room.y + room.d;
  const outward = side === "front" || side === "left" ? -1 : 1;
  return { alongX, line, from, to, outward };
}

/** Moves one edge of a room to a new line, keeping the opposite edge where it is. */
function moveEdge(room: Room, alongX: boolean, oldLine: number, newLine: number): Room {
  if (alongX) {
    if (near(room.y, oldLine)) return { ...room, y: newLine, d: room.y + room.d - newLine };
    return { ...room, d: newLine - room.y };
  }
  if (near(room.x, oldLine)) return { ...room, x: newLine, w: room.x + room.w - newLine };
  return { ...room, w: newLine - room.x };
}

/**
 * Grows a room towards one side (or shrinks it, with a negative delta). Rooms on that side give up
 * or take the same depth; doors and windows in the moved wall move with it.
 */
export function resizeRoom(house: House, op: Extract<PatchOp, { op: "resizeRoom" }>): OpResult {
  const room = house.rooms.find((r) => r.id === op.roomId);
  if (!room) return fail("not-found", "That room does not exist.");
  const { alongX, line, from, to, outward } = edge(room, op.side);
  const newLine = line + outward * op.delta;
  const span = (r: Room) => (alongX ? [r.x, r.x + r.w] : [r.y, r.y + r.d]);
  const opposite = (r: Room) => near(alongX ? (outward < 0 ? r.y + r.d : r.y) : (outward < 0 ? r.x + r.w : r.x), line);
  const neighbours = house.rooms.filter((r) => r !== room && r.floor === room.floor && opposite(r)
    && Math.min(span(r)[1], to) - Math.max(span(r)[0], from) > GEOMETRY_TOLERANCE);
  const wider = neighbours.find((r) => span(r)[0] < from - GEOMETRY_TOLERANCE || span(r)[1] > to + GEOMETRY_TOLERANCE);
  if (wider) return fail("unsupported", `${wider.label} is wider than ${room.label}, so only part of their wall could move.`);

  const changed = new Set([room.id, ...neighbours.map((r) => r.id)]);
  const rooms = house.rooms.map((r) => (changed.has(r.id) ? moveEdge(r, alongX, line, newLine) : r));
  const movesWithWall = (o: Opening) => o.floor === room.floor && o.axis === (alongX ? "x" : "y")
    && near(alongX ? o.center[1] : o.center[0], line) && o.between.some((id) => changed.has(id))
    && (alongX ? o.center[0] : o.center[1]) > from - GEOMETRY_TOLERANCE && (alongX ? o.center[0] : o.center[1]) < to + GEOMETRY_TOLERANCE;
  const openings = house.openings.map((o): Opening => (movesWithWall(o)
    ? { ...o, center: alongX ? [o.center[0], newLine] : [newLine, o.center[1]] }
    : o));
  const refitted = refitOpenings({ ...house, rooms, openings });
  if ("stuck" in refitted) return fail("no-shared-wall", `The ${refitted.stuck.kind} ${refitted.stuck.id} would no longer fit in its wall.`);
  return done(refitted.house);
}
