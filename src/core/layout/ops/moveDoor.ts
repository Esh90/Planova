import type { House, Opening, PatchOp } from "@/core/contracts";
import { sharedWall } from "@/core/geometry";
import { DOOR_CORNER_GAP } from "../constants";
import { type OpResult, done, fail } from "./result";

/** Keeps the room the door serves, and connects it to another room through the middle of their shared wall. */
export function moveDoor(house: House, op: Extract<PatchOp, { op: "moveDoor" }>): OpResult {
  const door = house.openings.find((o) => o.id === op.openingId && o.kind === "door");
  const served = house.rooms.find((r) => r.id === door?.between[1]);
  const target = house.rooms.find((r) => r.id === op.toRoomId);
  if (!door || !served || !target) return fail("not-found", "That door or room does not exist.");
  const wall = sharedWall(served, target);
  if (!wall || wall.to - wall.from < door.width + DOOR_CORNER_GAP * 2) {
    return fail("no-shared-wall", `${served.label} and ${target.label} have no wall wide enough for this door.`);
  }
  const mid = (wall.from + wall.to) / 2;
  const moved: Opening = {
    ...door,
    between: [target.id, served.id],
    axis: wall.axis,
    center: wall.axis === "y" ? [wall.at, mid] : [mid, wall.at],
  };
  return done({ ...house, openings: house.openings.map((o) => (o.id === door.id ? moved : o)) });
}
