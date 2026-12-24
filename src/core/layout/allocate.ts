import { stackMinimum, type StackItem } from "./stacks";
import type { Frame } from "./frame";
import type { Program } from "./program";

/** The rooms for one floor, sorted into the left and right columns beside the hall. */
export interface FloorItems { left: StackItem[]; right: StackItem[]; frontLeft?: StackItem }
export interface Allocation { ground: FloorItems; upper: FloorItems | null }

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function bedroomItems(program: Program): (StackItem & { elder: boolean })[] {
  const used = new Set<string>();
  return program.bedrooms.map((spec, i) => {
    let id = `bed-${slug(spec.ownerName ?? spec.label.replace(/bedroom/i, "")) || i + 1}`;
    while (used.has(id)) id = `${id}-${i + 1}`;
    used.add(id);
    return { id, type: "bedroom", label: spec.label, ownerName: spec.ownerName, elder: spec.elder };
  });
}

const washroom = (n: number): StackItem => ({ id: n === 1 ? "washroom" : `washroom-${n}`, type: "washroom", label: n === 1 ? "Washroom" : `Washroom ${n}` });
const KITCHEN: StackItem = { id: "kitchen", type: "kitchen", label: "Kitchen" };
const FAMILY_LOUNGE: StackItem = { id: "lounge-upper", type: "lounge", label: "Family lounge" };
/** On small plots the stair arrives on an open landing instead of a family lounge. */
const LANDING: StackItem = { id: "landing", type: "terrace", label: "Landing" };

/** Adds each item to whichever column is shorter so far, so the two columns stay balanced. */
function distribute(items: StackItem[], left: StackItem[], right: StackItem[], frame: Frame, rightTail: StackItem[] = []) {
  for (const item of items) {
    const leftNeed = frame.leftWidth > 0 ? stackMinimum([...left, item], frame.leftWidth) : Infinity;
    const rightNeed = stackMinimum([...right, item, ...rightTail], frame.rightWidth);
    (leftNeed <= rightNeed ? left : right).push(item);
  }
}

/**
 * Sorts the family's rooms onto one or two floors. The kitchen always stays downstairs, and so do
 * elders and one more bedroom unless `bedroomsDownstairs` is false, for plots too small for that.
 */
export function allocate(program: Program, frame: Frame, floors: 1 | 2, bedroomsDownstairs = true): Allocation {
  const bedrooms = bedroomItems(program);
  const washrooms = Array.from({ length: program.washrooms }, (_, i) => washroom(i + 1));
  const extras: StackItem[] = program.extras.map((extra) => ({ id: extra.type, type: extra.type, label: extra.label }));
  // The first washroom sits right behind the lounge, off the hall, so guests reach it without a bedroom.
  const left: StackItem[] = frame.leftWidth > 0 ? [washrooms[0]] : [];
  const right: StackItem[] = frame.leftWidth > 0 ? [] : [washrooms[0]];
  const kitchenAtBack = frame.arrangement === "wide";
  if (!kitchenAtBack) right.unshift(KITCHEN);
  const tail = kitchenAtBack ? [KITCHEN] : [];

  if (floors === 1) {
    distribute([...bedrooms, ...washrooms.slice(1), ...extras], left, right, frame, tail);
    return { ground: { left, right: [...right, ...tail] }, upper: null };
  }

  const elders = bedrooms.filter((b) => b.elder);
  const downstairs = !bedroomsDownstairs ? [] : elders.length > 0 ? elders : bedrooms.slice(0, 1);
  const upstairs = bedrooms.filter((b) => !downstairs.includes(b));
  const upperWashrooms = washrooms.slice(1, 1 + Math.ceil((washrooms.length - 1) / 2));
  const groundWashrooms = washrooms.slice(1 + upperWashrooms.length);
  distribute([...downstairs, ...groundWashrooms, ...extras], left, right, frame, tail);

  const upperLeft: StackItem[] = [];
  // A family lounge upstairs only if the column still has room for a bedroom behind it.
  const sample: StackItem = { id: "sample", type: "bedroom", label: "" };
  const roomy = stackMinimum([FAMILY_LOUNGE, sample], frame.rightWidth) <= frame.backEnd - frame.frontEnd;
  const upperRight: StackItem[] = [roomy ? FAMILY_LOUNGE : LANDING];
  const frontLeft = frame.leftWidth > 0 ? upstairs.shift() : undefined;
  distribute([...upstairs, ...upperWashrooms], upperLeft, upperRight, frame);
  return { ground: { left, right: [...right, ...tail] }, upper: { left: upperLeft, right: upperRight, frontLeft } };
}
