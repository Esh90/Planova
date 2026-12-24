import type { House, HousePatch, Opening, PatchError, PatchOp, Result, Room } from "@/core/contracts";

const WALL_TOLERANCE = 0.01;
const DOOR_CLEARANCE = 0.1;

type OpResult = Result<House, PatchError>;
const fail = (code: PatchError["code"], message: string): OpResult => ({ ok: false, error: { code, message } });

interface SharedWall { axis: Opening["axis"]; at: number; from: number; to: number }

function sharedWall(a: Room, b: Room): SharedWall | null {
  if (a.floor !== b.floor) return null;
  const near = (p: number, q: number) => Math.abs(p - q) < WALL_TOLERANCE;
  const x = near(a.x + a.w, b.x) ? b.x : near(b.x + b.w, a.x) ? a.x : null;
  if (x !== null) {
    const from = Math.max(a.y, b.y), to = Math.min(a.y + a.d, b.y + b.d);
    if (to > from) return { axis: "y", at: x, from, to };
  }
  const y = near(a.y + a.d, b.y) ? b.y : near(b.y + b.d, a.y) ? a.y : null;
  if (y !== null) {
    const from = Math.max(a.x, b.x), to = Math.min(a.x + a.w, b.x + b.w);
    if (to > from) return { axis: "x", at: y, from, to };
  }
  return null;
}

function moveDoor(house: House, op: Extract<PatchOp, { op: "moveDoor" }>): OpResult {
  const door = house.openings.find((o) => o.id === op.openingId && o.kind === "door");
  const served = house.rooms.find((r) => r.id === door?.between[1]);
  const target = house.rooms.find((r) => r.id === op.toRoomId);
  if (!door || !served || !target) return fail("not-found", "That door or room does not exist.");
  const wall = sharedWall(served, target);
  if (!wall || wall.to - wall.from < door.width + DOOR_CLEARANCE * 2) {
    return fail("no-shared-wall", `${served.label} and ${target.label} have no wall wide enough for this door.`);
  }
  const mid = (wall.from + wall.to) / 2;
  const moved: Opening = {
    ...door,
    between: [target.id, served.id],
    axis: wall.axis,
    center: wall.axis === "y" ? [wall.at, mid] : [mid, wall.at],
  };
  return { ok: true, value: { ...house, openings: house.openings.map((o) => (o.id === door.id ? moved : o)) } };
}

function applyOp(house: House, op: PatchOp): OpResult {
  switch (op.op) {
    case "moveDoor":
      return moveDoor(house, op);
    case "setScreen":
      if (!house.openings.some((o) => o.id === op.openingId)) return fail("not-found", "That window does not exist.");
      return {
        ok: true,
        value: { ...house, openings: house.openings.map((o) => (o.id === op.openingId ? { ...o, screen: op.screen } : o)) },
      };
    case "setFinish":
      return { ok: true, value: { ...house, finishes: { ...house.finishes, [op.key]: op.value } } };
    default:
      return fail("unsupported", "This change is not ready yet."); // Completed in E8.
  }
}

/** Applies every operation or none. The original house is never changed. */
export function applyPatch(house: House, patch: HousePatch): Result<House, PatchError> {
  let current = house;
  for (const op of patch.ops) {
    const next = applyOp(current, op);
    if (!next.ok) return next;
    current = next.value;
  }
  return { ok: true, value: current };
}
