import type { House, Opening, PatchOp, Room } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, OUTDOOR_ROOM_TYPES, near } from "@/core/geometry";
import { INNER_DOOR_WIDTH, MIN_ROOM, PRIVACY } from "../constants";
import { doorBetween, windowOn } from "../openingPlan";
import { openingFits } from "../validate";
import { refitOpenings } from "./refitOpenings";
import { type OpResult, done, fail } from "./result";

type SplitRoom = Extract<PatchOp, { op: "splitRoom" }>;

function uniqueId(house: House, type: string): string {
  let id = type;
  for (let n = 2; house.rooms.some((r) => r.id === id); n++) id = `${type}-${n}`;
  return id;
}

/** The strip on one side of a room, and what is left of the room. */
function cut(room: Room, side: SplitRoom["side"], size: number): { strip: Room; rest: Room } {
  switch (side) {
    case "back": return { strip: { ...room, y: room.y + room.d - size, d: size }, rest: { ...room, d: room.d - size } };
    case "front": return { strip: { ...room, d: size }, rest: { ...room, y: room.y + size, d: room.d - size } };
    case "left": return { strip: { ...room, w: size }, rest: { ...room, x: room.x + size, w: room.w - size } };
    case "right": return { strip: { ...room, x: room.x + room.w - size, w: size }, rest: { ...room, w: room.w - size } };
  }
}

/**
 * Takes a strip off one side of a room for a new room, such as a dirty kitchen behind the kitchen, with
 * a door between the two. Doors and windows in the strip's walls now open into the new room.
 */
export function splitRoom(house: House, op: SplitRoom): OpResult {
  const room = house.rooms.find((r) => r.id === op.roomId);
  if (!room) return fail("not-found", "That room does not exist.");
  const across = op.side === "front" || op.side === "back" ? room.d : room.w;
  const need = MIN_ROOM[op.type].side;
  if (op.size < need - GEOMETRY_TOLERANCE) return fail("too-small", `A ${op.label.toLowerCase()} needs at least ${need} m, so take at least that much.`);
  if (op.size > across - MIN_ROOM[room.type].side + GEOMETRY_TOLERANCE) {
    return fail("too-small", `${room.label} is ${across.toFixed(1)} m across, so taking ${op.size.toFixed(1)} m would leave it too small. Grow it first, or take less.`);
  }
  const id = uniqueId(house, op.type);
  const { strip, rest } = cut(room, op.side, op.size);
  const added: Room = { ...strip, id, type: op.type, label: op.label, privacy: PRIVACY[op.type] };
  delete added.ownerName;
  const rooms = [...house.rooms.map((r) => (r.id === room.id ? rest : r)), added];
  const shaped = { ...house, rooms };

  // Each old opening stays with what is left of the room, or moves to the new room if it now lies in its walls.
  const openings = house.openings.map((opening): Opening => {
    if (!opening.between.includes(room.id) || openingFits(shaped, opening)) return opening;
    const moved = { ...opening, between: opening.between.map((b) => (b === room.id ? id : b)) as [string, string] };
    return openingFits(shaped, moved) ? moved : opening;
  });
  const door = doorBetween(`d-${id}`, rest, added, INNER_DOOR_WIDTH);
  if (!door) return fail("no-shared-wall", `${op.label} would have no door into ${room.label}.`);
  const withDoor = [...openings, door];
  // A new indoor room on the front or back of the house gets a window of its own, if it has none.
  const floorRooms = rooms.filter((r) => r.floor === room.floor);
  const [front, back] = [Math.min(...floorRooms.map((r) => r.y)), Math.max(...floorRooms.map((r) => r.y + r.d))];
  const outside = near(added.y, front) ? "front" : near(added.y + added.d, back) ? "back" : null;
  const hasWindow = withDoor.some((o) => o.kind === "window" && o.between.includes(id));
  const window = !hasWindow && outside && !OUTDOOR_ROOM_TYPES.has(op.type) ? windowOn(`w-${id}`, added, outside) : null;
  const refitted = refitOpenings({ ...shaped, openings: window ? [...withDoor, window] : withDoor });
  if ("stuck" in refitted) return fail("no-shared-wall", `The ${refitted.stuck.kind} ${refitted.stuck.id} would no longer fit in its wall.`);
  return done(refitted.house);
}
