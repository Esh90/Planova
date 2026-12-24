import type { Room, RoomType } from "@/core/contracts";
import { FRONT_BAND_DEPTH, PRIVACY } from "./constants";
import type { FloorItems } from "./allocate";
import type { Frame } from "./frame";
import { placeStack, stackDepths, type StackItem, withFiller } from "./stacks";

const room = (id: string, type: RoomType, label: string, floor: number, x: number, y: number, w: number, d: number): Room =>
  ({ id, type, label, floor, x, y, w, d, privacy: PRIVACY[type] });

const UPPER_TERRACE: Omit<StackItem, "id"> = { type: "terrace", label: "Terrace" };

/** The two columns beside the hall. Null if they don't fit; an empty upper column becomes terrace. */
function columns(frame: Frame, items: FloorItems, floor: number): Room[] | null {
  const available = frame.backEnd - frame.frontEnd;
  const rooms: Room[] = [];
  const sides: [StackItem[], number, number, string][] = [
    [items.left, 0, frame.leftWidth, "left"],
    [items.right, frame.rightX, frame.rightWidth, "right"],
  ];
  for (const [list, x, w, name] of sides) {
    if (w <= 0) continue;
    const base = list.length > 0 || floor === 0 ? list : [{ ...UPPER_TERRACE, id: `terrace-${name}` }];
    const stack = withFiller(base, w, available, name, floor);
    const depths = stackDepths(stack, w, available);
    if (!depths) return null;
    rooms.push(...placeStack(stack, depths, x, w, frame.frontEnd, floor));
  }
  return rooms;
}

/** Porch, guest lounge and lounge, hall, the two columns of rooms, and the back yard. */
export function groundFloor(frame: Frame, items: FloorItems): Room[] | null {
  const { width, depth, porch, frontEnd, backEnd } = frame;
  const stacks = columns(frame, items, 0);
  if (!stacks) return null;
  const front = frame.guestLounge
    ? [
      room("guest-lounge", "guestLounge", "Guest lounge", 0, 0, porch, frame.leftWidth, FRONT_BAND_DEPTH),
      room("lounge", "lounge", "Lounge", 0, frame.leftWidth, porch, width - frame.leftWidth, FRONT_BAND_DEPTH),
    ]
    : [room("lounge", "lounge", "Lounge", 0, 0, porch, width, FRONT_BAND_DEPTH)];
  return [
    room("porch", "porch", "Porch", 0, 0, 0, width, porch),
    ...front,
    room("hall", "hall", "Hall", 0, frame.hallX, frontEnd, frame.hallWidth, backEnd - frontEnd),
    ...stacks,
    ...(depth - backEnd > 0 ? [room("yard", "yard", "Back yard", 0, 0, backEnd, width, depth - backEnd)] : []),
  ];
}

/** Upstairs: a hall from front to back, a bedroom over the guest lounge, a terrace over the lounge. */
export function upperFloor(frame: Frame, items: FloorItems): Room[] | null {
  const { width, porch, backEnd } = frame;
  const stacks = columns(frame, items, 1);
  if (!stacks) return null;
  const terraceX = frame.hallX + frame.hallWidth;
  const front: Room[] = [room("terrace", "terrace", "Terrace", 1, terraceX, porch, width - terraceX, FRONT_BAND_DEPTH)];
  if (items.frontLeft && frame.leftWidth > 0) {
    const { id, type, label, ownerName } = items.frontLeft;
    front.push({ ...room(id, type, label, 1, 0, porch, frame.leftWidth, FRONT_BAND_DEPTH), ...(ownerName ? { ownerName } : {}) });
  }
  return [room("hall-upper", "hall", "Upstairs hall", 1, frame.hallX, porch, frame.hallWidth, backEnd - porch), ...front, ...stacks];
}
