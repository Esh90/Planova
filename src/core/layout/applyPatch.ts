import type { House, HousePatch, PatchError, PatchOp, Result } from "@/core/contracts";
import { addRoom } from "./ops/addRoom";
import { changeRoom } from "./ops/changeRoom";
import { moveDoor } from "./ops/moveDoor";
import { moveWindow } from "./ops/moveWindow";
import { resizeRoom } from "./ops/resizeRoom";
import { type OpResult, done, fail } from "./ops/result";
import { splitRoom } from "./ops/splitRoom";
import { findLayoutProblem, reachableRooms } from "./validate";

function applyOp(house: House, op: PatchOp): OpResult {
  switch (op.op) {
    case "moveDoor":
      return moveDoor(house, op);
    case "resizeRoom":
      return resizeRoom(house, op);
    case "addRoom":
      return addRoom(house, op);
    case "changeRoom":
      return changeRoom(house, op);
    case "splitRoom":
      return splitRoom(house, op);
    case "moveWindow":
      return moveWindow(house, op);
    case "setScreen":
      if (!house.openings.some((o) => o.id === op.openingId)) return fail("not-found", "That window does not exist.");
      return done({ ...house, openings: house.openings.map((o) => (o.id === op.openingId ? { ...o, screen: op.screen } : o)) });
    case "setFinish":
      return done({ ...house, finishes: { ...house.finishes, [op.key]: op.value } });
  }
}

/** A change must keep the plan sound and must not cut anyone off from a room they could reach before. */
function checkResult(before: House, after: House): PatchError | null {
  const problem = findLayoutProblem(after);
  if (problem) return problem;
  const reachableBefore = reachableRooms(before);
  const reachableAfter = reachableRooms(after);
  const added = after.rooms.filter((r) => !before.rooms.some((b) => b.id === r.id));
  const lost = [...reachableBefore].find((id) => after.rooms.some((r) => r.id === id) && !reachableAfter.has(id))
    ?? added.find((room) => !reachableAfter.has(room.id))?.id;
  if (!lost) return null;
  const label = after.rooms.find((r) => r.id === lost)?.label ?? lost;
  return { code: "no-shared-wall", message: `You could no longer walk into ${label}.` };
}

/** Applies every operation or none. The original house is never changed. */
export function applyPatch(house: House, patch: HousePatch): Result<House, PatchError> {
  let current = house;
  for (const op of patch.ops) {
    const next = applyOp(current, op);
    if (!next.ok) return next;
    const problem = checkResult(current, next.value);
    if (problem) return { ok: false, error: problem };
    current = next.value;
  }
  return { ok: true, value: current };
}
