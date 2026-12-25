import type { Room, RoomType } from "@/core/contracts";
import { FRONT_BAND_DEPTH, PRIVACY } from "./constants";
import type { FloorItems } from "./allocate";
import type { Frame } from "./frame";
import { openPlanRooms } from "./openPlan";
import { placeStack, stackDepths, stackMinimum, type StackItem, withFiller } from "./stacks";

const room = (id: string, type: RoomType, label: string, floor: number, x: number, y: number, w: number, d: number): Room =>
  ({ id, type, label, floor, x, y, w, d, privacy: PRIVACY[type] });

const UPPER_TERRACE: Omit<StackItem, "id"> = { type: "terrace", label: "Terrace" };
/** A back yard at least this deep is a garden rather than a strip for light and air. */
const GARDEN_SIZE = 2;

/** The stretches of a column that hold rooms: all of it, or the parts either side of a garden. */
function segmentsOf(frame: Frame, column: "left" | "right"): [number, number][] {
  const { garden, frontEnd, backEnd } = frame;
  if (!garden || garden.column !== column) return [[frontEnd, backEnd]];
  return ([[frontEnd, garden.from], [garden.to, backEnd]] as [number, number][]).filter(([a, b]) => b - a > 0.3);
}

/** Splits a column's rooms between its stretches, front to back, filling each before the next. */
function shareOut(list: StackItem[], segments: [number, number][], width: number): StackItem[][] | null {
  const shares: StackItem[][] = segments.map(() => []);
  let s = 0;
  for (const item of list) {
    while (s < segments.length && stackMinimum([...shares[s], item], width) > segments[s][1] - segments[s][0]) s++;
    if (s === segments.length) return null;
    shares[s].push(item);
  }
  return shares;
}

/**
 * The two columns beside the hall. Null if they don't fit. An empty stretch upstairs becomes terrace;
 * downstairs it becomes a sitting room or store.
 */
function columns(frame: Frame, items: FloorItems, floor: number): Room[] | null {
  const rooms: Room[] = [];
  const sides: [StackItem[], number, number, "left" | "right"][] = [
    [items.left, 0, frame.leftWidth, "left"],
    [items.right, frame.rightX, frame.rightWidth, "right"],
  ];
  for (const [list, x, w, name] of sides) {
    if (w <= 0) continue;
    const segments = segmentsOf(frame, name);
    const shares = shareOut(list, segments, w);
    if (!shares) return null;
    for (const [i, [from, to]] of segments.entries()) {
      const tag = segments.length > 1 ? `${name}-${i + 1}` : name;
      const base = shares[i].length > 0 || floor === 0 ? shares[i] : [{ ...UPPER_TERRACE, id: floor === 1 ? `terrace-${tag}` : `terrace-${tag}-${floor}` }];
      const stack = withFiller(base, w, to - from, tag, floor);
      const depths = stackDepths(stack, w, to - from);
      if (!depths) return null;
      rooms.push(...placeStack(stack, depths, x, w, from, floor));
    }
  }
  return rooms;
}

/** The garden or courtyard itself: open ground, entered from the hall. */
function gardenRoom(frame: Frame): Room[] {
  const { garden } = frame;
  if (!garden) return [];
  const [x, w] = garden.column === "left" ? [0, frame.leftWidth] : [frame.rightX, frame.rightWidth];
  const label = garden.kind === "garden" ? "Garden" : "Courtyard";
  return [room(garden.kind, "yard", label, 0, x, garden.from, w, garden.to - garden.from)];
}

/** The open strip down the right side: a side passage, or a side garden on a corner plot. */
function sideStrip(frame: Frame): Room[] {
  if (!frame.side) return [];
  const [id, label] = frame.side.kind === "corner" ? ["side-garden", "Side garden"] : ["side-passage", "Side passage"];
  return [room(id, "yard", label, 0, frame.bodyWidth, frame.porch, frame.side.width, frame.backEnd - frame.porch)];
}

/** Behind the lounge: a hall with a column of rooms each side, or an open dining space and a row of rooms. */
function middle(frame: Frame, items: FloorItems): Room[] | null {
  if (frame.openPlan) return openPlanRooms(frame, items);
  const stacks = columns(frame, items, 0);
  if (!stacks) return null;
  const hall = room("hall", "hall", "Hall", 0, frame.hallX, frame.frontEnd, frame.hallWidth, frame.backEnd - frame.frontEnd);
  return [hall, ...stacks, ...gardenRoom(frame)];
}

/** Porch, guest lounge and lounge, the rooms behind them, any side strip, and the back yard. */
export function groundFloor(frame: Frame, items: FloorItems): Room[] | null {
  const { width, depth, porch, backEnd, bodyWidth } = frame;
  const rooms = middle(frame, items);
  if (!rooms) return null;
  const front = frame.guestLounge
    ? [
      room("guest-lounge", "guestLounge", "Guest lounge", 0, 0, porch, frame.leftWidth, FRONT_BAND_DEPTH),
      room("lounge", "lounge", "Lounge", 0, frame.leftWidth, porch, bodyWidth - frame.leftWidth, FRONT_BAND_DEPTH),
    ]
    : [room("lounge", "lounge", "Lounge", 0, 0, porch, bodyWidth, FRONT_BAND_DEPTH)];
  const lawn = frame.frontLawn;
  const yardLabel = depth - backEnd >= GARDEN_SIZE ? "Back garden" : "Back yard";
  return [
    room("porch", "porch", "Porch", 0, lawn, 0, width - lawn, porch),
    ...(lawn > 0 ? [room("front-lawn", "yard", "Front lawn", 0, 0, 0, lawn, porch)] : []),
    ...front,
    ...rooms,
    ...sideStrip(frame),
    ...(depth - backEnd > 0 ? [room("yard", "yard", yardLabel, 0, 0, backEnd, width, depth - backEnd)] : []),
  ];
}

const STOREY_NAMES = ["Ground floor", "Upstairs", "Second floor", "Third floor"];

/**
 * An upper floor: a hall from front to back, a bedroom over the front, and a terrace over the lounge
 * where the stair comes up. Every upper floor is laid out the same way, so the stair stacks.
 */
export function upperFloor(frame: Frame, items: FloorItems, floor = 1): Room[] | null {
  const { bodyWidth, porch, backEnd } = frame;
  const stacks = columns(frame, items, floor);
  if (!stacks) return null;
  const suffix = floor === 1 ? "" : `-${floor}`;
  const terraceX = frame.hallX + frame.hallWidth;
  const front: Room[] = [room(`terrace${suffix}`, "terrace", "Terrace", floor, terraceX, porch, bodyWidth - terraceX, FRONT_BAND_DEPTH)];
  if (items.frontLeft && frame.leftWidth > 0) {
    const { id, type, label, ownerName } = items.frontLeft;
    front.push({ ...room(id, type, label, floor, 0, porch, frame.leftWidth, FRONT_BAND_DEPTH), ...(ownerName ? { ownerName } : {}) });
  }
  const hall = room(`hall-upper${suffix}`, "hall", `${STOREY_NAMES[floor] ?? `Floor ${floor + 1}`} hall`, floor, frame.hallX, porch, frame.hallWidth, backEnd - porch);
  return [hall, ...front, ...stacks];
}
