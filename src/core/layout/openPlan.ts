import type { Room, RoomType } from "@/core/contracts";
import { PRIVACY } from "./constants";
import type { FloorItems } from "./allocate";
import { type Frame, OPEN_PLAN } from "./frame";
import { stackDepths, type StackItem, withFiller } from "./stacks";

/** Left to right along the back row: bedrooms first, the kitchen last, nearest any side door. */
const ROW_ORDER: Partial<Record<RoomType, number>> = { bedroom: 0, prayer: 1, store: 2, washroom: 3, lounge: 4, kitchen: 5 };

/**
 * Widths each room needs in the row to be pleasant rather than merely legal: a bed with space to walk
 * past it, a counter run with room to stand. Narrower rows go to two floors or the hall plan instead.
 */
const ROW_WIDTH: Partial<Record<RoomType, number>> = { bedroom: 3, kitchen: 2.4, washroom: 1.5, prayer: 2, store: 1.2 };

const room = (item: StackItem, x: number, y: number, w: number, d: number): Room => ({
  id: item.id, type: item.type, label: item.label, floor: 0, x, y, w, d, privacy: PRIVACY[item.type],
  ...(item.ownerName ? { ownerName: item.ownerName } : {}),
});

/**
 * Behind the lounge, an open dining space the full width of the house, and one row of rooms behind
 * it, each opening off the dining space. Null if the rooms don't fit side by side.
 */
export function openPlanRooms(frame: Frame, items: FloorItems): Room[] | null {
  const { frontEnd, backEnd, bodyWidth } = frame;
  const available = backEnd - frontEnd;
  const rowDepth = Math.min(OPEN_PLAN.rowMax, available - OPEN_PLAN.diningMin);
  if (rowDepth < OPEN_PLAN.rowMin) return null;
  const diningDepth = available - rowDepth;
  const all = [...items.left, ...items.right];
  const isEnsuite = (item: StackItem) => item.id.startsWith("ensuite-");
  // Each bedroom is followed by its attached washroom, so the two share a wall.
  const list = all.filter((item) => !isEnsuite(item)).sort((a, b) => (ROW_ORDER[a.type] ?? 1) - (ROW_ORDER[b.type] ?? 1))
    .flatMap((item) => [item, ...all.filter((other) => other.id === `ensuite-${item.id}`)]);
  if (list.reduce((sum, item) => sum + (ROW_WIDTH[item.type] ?? 0), 0) > bodyWidth) return null;
  // A row across the house is a column turned on its side: its rooms share the width as a column shares depth.
  const row = withFiller(list, rowDepth, bodyWidth, "row", 0);
  const widths = stackDepths(row, rowDepth, bodyWidth);
  if (!widths) return null;
  const dining: Room = { id: "dining", type: "lounge", label: "Dining", floor: 0, x: 0, y: frontEnd, w: bodyWidth, d: diningDepth, privacy: "family" };
  let x = 0;
  const rooms = row.map((item, i) => {
    const placed = room(item, x, frontEnd + diningDepth, widths[i], rowDepth);
    x += widths[i];
    return placed;
  });
  return [dining, ...rooms];
}
