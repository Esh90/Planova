import type { House, PatchOp } from "@/core/contracts";
import { PRIVACY } from "../constants";
import { type OpResult, done, fail } from "./result";

type ChangeRoom = Extract<PatchOp, { op: "changeRoom" }>;

/** Rooms that hold the way up and down: changing what they are would leave the floors above unreachable. */
const HOLDS_STAIR = new Set(["stairs", "lounge"]);

/** Turns a room into another kind or gives it a new name, in place. Its walls, doors and windows stay. */
export function changeRoom(house: House, op: ChangeRoom): OpResult {
  const room = house.rooms.find((r) => r.id === op.roomId);
  if (!room) return fail("not-found", "That room does not exist.");
  const type = op.type ?? room.type;
  const upstairs = house.rooms.some((r) => r.floor > room.floor);
  if (type !== room.type && HOLDS_STAIR.has(room.type) && room.floor === 0 && upstairs) {
    return fail("unsupported", `${room.label} holds the stair, so it has to stay a ${room.label.toLowerCase()}. Another room can change instead.`);
  }
  return done({ ...house, rooms: house.rooms.map((r) => (r.id === room.id ? { ...r, type, label: op.label, privacy: PRIVACY[type] } : r)) });
}
