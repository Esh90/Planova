import type { House, Opening, PatchOp, Room } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, OUTDOOR_ROOM_TYPES, type Rect, containsPoint, near, overlapArea, sharedWall, stairPosition } from "@/core/geometry";
import { INNER_DOOR_WIDTH, MIN_ROOM, PREFERRED_DEPTH, PRIVACY } from "../constants";
import { doorBetween, windowOn } from "../openingPlan";
import { SPARE_ROOM, SPARE_SPACE } from "../stacks";
import { type OpResult, done, fail } from "./result";

type AddRoom = Extract<PatchOp, { op: "addRoom" }>;

/** Upstairs rooms can be reached from these. */
const CONNECTORS = new Set(["terrace", "hall", "lounge"]);
/** Ground rooms we would build over first, in order. The lounge holds the stair, so it comes last. */
const BUILD_OVER = ["guestLounge", "bedroom", "prayer", "store", "washroom", "kitchen", "hall"];
const STAIR_LANDING = 0.35;

const footprint = (rooms: Room[]): Rect => {
  const [x0, y0] = [Math.min(...rooms.map((r) => r.x)), Math.min(...rooms.map((r) => r.y))];
  const [x1, y1] = [Math.max(...rooms.map((r) => r.x + r.w)), Math.max(...rooms.map((r) => r.y + r.d))];
  return { x: x0, y: y0, w: x1 - x0, d: y1 - y0 };
};

function uniqueId(house: House, type: string): string {
  let id = `${type}-upper`;
  for (let n = 2; house.rooms.some((r) => r.id === id); n++) id = `${type}-upper-${n}`;
  return id;
}

/** Takes the back part of a terrace for a new room, leaving the stair and its landing in the terrace. */
function carve(terrace: Room, op: AddRoom, keep: [number, number][]): { room: Rect; rest: Rect } | null {
  const depth = Math.max(MIN_ROOM[op.type].side, PREFERRED_DEPTH[op.type] ?? MIN_ROOM[op.type].side);
  const rest: Rect = { x: terrace.x, y: terrace.y, w: terrace.w, d: terrace.d - depth };
  if (rest.d < MIN_ROOM.terrace.side || keep.some((point) => !containsPoint(rest, point))) return null;
  return { room: { x: terrace.x, y: terrace.y + rest.d, w: terrace.w, d: depth }, rest };
}

/** An upstairs store, sitting room or spare terrace strip that a requested room can replace. */
function spareRoom(upper: Room[], op: AddRoom, keep: [number, number][]): Room | undefined {
  const spare = (r: Room) => r.type === "store" || r.label === SPARE_ROOM || r.label === SPARE_SPACE || (r.type === "terrace" && r.id !== "terrace");
  return upper.find((r) => spare(r) && !keep.some((point) => containsPoint(r, point, GEOMETRY_TOLERANCE))
    && Math.min(r.w, r.d) >= MIN_ROOM[op.type].side && r.w * r.d >= MIN_ROOM[op.type].area);
}

/** Adds a room upstairs: over a ground room, carved from the terrace, or in place of a spare room. */
export function addRoom(house: House, op: AddRoom): OpResult {
  if (op.floor === 0) return fail("unsupported", "The ground floor has no empty space. Take a strip off a roomy room for it, or turn a room such as the store into it.");
  const below = house.rooms.filter((r) => r.floor === op.floor - 1 && !OUTDOOR_ROOM_TYPES.has(r.type));
  const upper = house.rooms.filter((r) => r.floor === op.floor);
  if (below.length === 0) return fail("unsupported", "There is nothing below to build on.");
  const area = footprint(below);
  const stair = stairPosition(house);
  if (!stair) return fail("unsupported", "There is no lounge for a stair.");
  const landing: [number, number] = [stair.x + stair.w / 2, stair.y + stair.d + STAIR_LANDING];
  const keep: [number, number][] = [[stair.x + stair.w / 2, stair.y + stair.d / 2], landing];

  let rect: Rect | null = null;
  let rooms = house.rooms;
  let replaced: string | null = null;
  const terrace = upper.find((r) => r.type === "terrace" && (op.overRoomId === undefined || r.id === op.overRoomId));
  const base = op.overRoomId ? below.find((r) => r.id === op.overRoomId) : undefined;
  if (op.overRoomId && !base && !terrace) return fail("not-found", "That room does not exist downstairs.");
  if (base || upper.length === 0) {
    const options = base ? [base] : BUILD_OVER.flatMap((type) => below.filter((r) => r.type === type));
    rect = options.find((r) => !keep.some((point) => containsPoint(r, point, GEOMETRY_TOLERANCE))
      && upper.every((u) => overlapArea(u, r) < GEOMETRY_TOLERANCE)) ?? null;
    if (!rect) return fail("unsupported", "There is no free space upstairs for that room.");
  } else {
    const cut = terrace && carve(terrace, op, keep.filter((point) => containsPoint(terrace, point)));
    const spare = cut ? undefined : spareRoom(upper, op, keep);
    if (cut && terrace) {
      rect = cut.room;
      rooms = rooms.map((r) => (r.id === terrace.id ? { ...r, ...cut.rest } : r));
    } else if (spare) {
      rect = spare;
      replaced = spare.id;
      rooms = rooms.filter((r) => r.id !== spare.id);
    } else {
      return fail("too-small", "There is no free space upstairs for that room.");
    }
  }

  const id = uniqueId(house, op.type);
  const added: Room = { id, type: op.type, label: op.label, floor: op.floor, x: rect.x, y: rect.y, w: rect.w, d: rect.d, privacy: PRIVACY[op.type] };
  rooms = [...rooms, added];
  if (upper.length === 0) {
    // First room upstairs: the rest of the roof beside it becomes a terrace that holds the stair.
    const rightOfRoom = added.x + added.w < area.x + area.w - GEOMETRY_TOLERANCE;
    const open: Room = {
      id: "terrace", type: "terrace", label: "Terrace", floor: op.floor, privacy: PRIVACY.terrace, y: area.y, d: area.d,
      x: rightOfRoom ? added.x + added.w : area.x, w: rightOfRoom ? area.x + area.w - added.x - added.w : added.x - area.x,
    };
    if (open.w < MIN_ROOM.terrace.side || keep.some((point) => !containsPoint(open, point))) {
      return fail("unsupported", "A stair could not reach that room.");
    }
    rooms = [...rooms, open];
  }
  if (replaced) {
    // The new room takes over the spare room's doors, as proper doors.
    const openings = house.openings.map((o): Opening => (o.between.includes(replaced!)
      ? { ...o, kind: o.kind === "window" ? "window" : "door", between: o.between.map((b) => (b === replaced ? id : b)) as [string, string] }
      : o));
    return done({ ...house, rooms, openings });
  }
  const connector = rooms.find((r) => r.floor === op.floor && r.id !== id && CONNECTORS.has(r.type) && sharedWall(r, added));
  const door = connector && doorBetween(`d-${id}`, connector, added, INNER_DOOR_WIDTH);
  if (!door) return fail("no-shared-wall", `${op.label} would have no door to the rest of the floor.`);
  const side = near(added.y, area.y) ? "front" : near(added.y + added.d, area.y + area.d) ? "back" : null;
  const window = OUTDOOR_ROOM_TYPES.has(op.type) || !side ? null : windowOn(`w-${id}`, added, side);
  const openings: Opening[] = [...house.openings, door, ...(window ? [window] : [])];
  return done({ ...house, rooms, openings });
}
