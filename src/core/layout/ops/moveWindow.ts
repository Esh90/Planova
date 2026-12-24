import type { House, Opening, PatchOp } from "@/core/contracts";
import { OUTDOOR_ROOM_TYPES, OUTSIDE, type Interval, alongWall, near, sharedWall } from "@/core/geometry";
import { WINDOW_MAX } from "../constants";
import { outsideOpening, sideOf } from "../openingPlan";
import { type OpResult, done, fail } from "./result";

/** Moves a window to another side of its room, onto the part of that side that faces outside. */
export function moveWindow(house: House, op: Extract<PatchOp, { op: "moveWindow" }>): OpResult {
  const window = house.openings.find((o) => o.id === op.openingId && o.kind === "window");
  const room = house.rooms.find((r) => r.id === window?.between.find((id) => id !== OUTSIDE));
  if (!window || !room) return fail("not-found", "That window does not exist.");
  const edge = sideOf(room, op.toSide);
  // Indoor rooms on that side block it; open-air rooms such as the porch or terrace don't.
  const covered: Interval[] = house.rooms
    .filter((r) => r !== room && r.floor === room.floor && !OUTDOOR_ROOM_TYPES.has(r.type))
    .map((r) => sharedWall(room, r))
    .filter((wall) => wall !== null && wall.axis === edge.axis && near(wall.at, edge.at))
    .map((wall) => ({ from: wall!.from, to: wall!.to }));
  const taken = house.openings
    .filter((o) => o.id !== window.id && o.floor === room.floor && o.axis === edge.axis && near(o.axis === "x" ? o.center[1] : o.center[0], edge.at))
    .map((o) => ({ from: alongWall(o) - o.width / 2, to: alongWall(o) + o.width / 2 }));
  const placed = outsideOpening(window.id, room, op.toSide, "window", Math.min(WINDOW_MAX, window.width), { avoid: [...covered, ...taken] });
  if (!placed) return fail("no-shared-wall", `The ${op.toSide} of ${room.label} has no outside wall for a window.`);
  const moved: Opening = { ...placed, sill: window.sill, head: window.head, screen: window.screen };
  return done({ ...house, openings: house.openings.map((o) => (o.id === window.id ? moved : o)) });
}
