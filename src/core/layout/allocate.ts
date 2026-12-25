import { stackMinimum, type StackItem } from "./stacks";
import type { Frame } from "./frame";
import { extraId, type Program } from "./program";

/** The rooms for one floor, sorted into the left and right columns beside the hall. */
export interface FloorItems { left: StackItem[]; right: StackItem[]; frontLeft?: StackItem }
/** The ground floor's rooms, and one set for each floor above it, lowest first. */
export interface Allocation { ground: FloorItems; uppers: FloorItems[] }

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

/** An attached washroom: its id names the bedroom it opens off, so the doors can be planned. */
export const ENSUITE_PREFIX = "ensuite-";
const ensuiteFor = (bed: StackItem): StackItem => ({ id: `${ENSUITE_PREFIX}${bed.id}`, type: "washroom", label: "Attached washroom" });

/**
 * Adds each unit to whichever column is shorter so far, so the two columns stay balanced. A unit is
 * one room, or a bedroom with its attached washroom, which stay next to each other.
 */
function distribute(units: StackItem[][], left: StackItem[], right: StackItem[], frame: Frame, rightTail: StackItem[] = []) {
  for (const unit of units) {
    const leftNeed = frame.leftWidth > 0 ? stackMinimum([...left, ...unit], frame.leftWidth) : Infinity;
    const rightNeed = stackMinimum([...right, ...unit, ...rightTail], frame.rightWidth);
    (leftNeed <= rightNeed ? left : right).push(...unit);
  }
}

const each = (items: StackItem[]) => items.map((item) => [item]);

/**
 * Sorts the family's rooms onto one or more floors. The kitchen always stays downstairs, and so do
 * elders and one more bedroom unless `bedroomsDownstairs` is 0, for plots too small for that. A larger
 * number keeps that many bedrooms downstairs, when the upper floor can't hold the rest.
 */
/** `extrasUpstairs` of the asked-for rooms, the last named, go upstairs when the ground floor is full. */
export function allocate(program: Program, frame: Frame, floors: number, bedroomsDownstairs = 1, extrasUpstairs = 0): Allocation {
  const bedrooms = bedroomItems(program);
  // Attached washrooms come first, one per bedroom in order; any washrooms left over are shared.
  const attached = program.attached ? Math.min(program.washrooms, bedrooms.length) : 0;
  const withBath = new Set(bedrooms.slice(0, attached).map(({ id }) => id));
  const unitOf = (bed: StackItem): StackItem[] => (withBath.has(bed.id) ? [bed, ensuiteFor(bed)] : [bed]);
  const washrooms = Array.from({ length: program.washrooms - attached }, (_, i) => washroom(i + 1));
  const extras: StackItem[] = program.extras.map((extra) => ({ id: extraId(extra.kind), type: extra.type, label: extra.label }));
  // The first washroom sits right behind the lounge, off the hall, so guests reach it without a bedroom.
  const common = washrooms.slice(0, 1);
  const left: StackItem[] = frame.leftWidth > 0 ? [...common] : [];
  const right: StackItem[] = frame.leftWidth > 0 ? [] : [...common];
  const kitchenAtBack = frame.arrangement === "wide";
  if (!kitchenAtBack) right.unshift(KITCHEN);
  const tail = kitchenAtBack ? [KITCHEN] : [];

  if (floors === 1) {
    distribute([...bedrooms.map(unitOf), ...each([...washrooms.slice(1), ...extras])], left, right, frame, tail);
    return { ground: { left, right: [...right, ...tail] }, uppers: [] };
  }

  const elders = bedrooms.filter((b) => b.elder);
  const downstairs = bedroomsDownstairs === 0 ? []
    : [...elders, ...bedrooms.filter((b) => !b.elder)].slice(0, Math.max(bedroomsDownstairs, elders.length));
  const upstairs = bedrooms.filter((b) => !downstairs.includes(b));
  const upperWashrooms = washrooms.slice(1, 1 + Math.ceil((washrooms.length - 1) / 2));
  const groundWashrooms = washrooms.slice(1 + upperWashrooms.length);
  const extrasUp = extras.slice(extras.length - extrasUpstairs);
  const extrasDown = extras.slice(0, extras.length - extrasUp.length);
  distribute([...downstairs.map(unitOf), ...each([...groundWashrooms, ...extrasDown])], left, right, frame, tail);

  // A family lounge upstairs only if the column still has room for a bedroom behind it.
  const sample: StackItem = { id: "sample", type: "bedroom", label: "" };
  const roomy = stackMinimum([FAMILY_LOUNGE, sample], frame.rightWidth) <= frame.backEnd - frame.frontEnd;
  // The bedrooms and washrooms upstairs are shared out evenly between the upper floors, lowest first.
  const levels = floors - 1;
  const share = <T,>(list: T[], level: number) => list.filter((_, i) => i % levels === level);
  const uppers = Array.from({ length: levels }, (_, level): FloorItems => {
    const suffix = level === 0 ? "" : `-${level + 1}`;
    const head = roomy ? FAMILY_LOUNGE : LANDING;
    const upperLeft: StackItem[] = [];
    const upperRight: StackItem[] = [{ ...head, id: `${head.id}${suffix}` }];
    const mine = share(upstairs, level);
    const frontLeft = frame.leftWidth > 0 ? mine.shift() : undefined;
    // The bedroom over the front keeps its washroom directly behind it, first in the left column.
    if (frontLeft && withBath.has(frontLeft.id)) upperLeft.push(ensuiteFor(frontLeft));
    distribute([...mine.map(unitOf), ...each([...share(upperWashrooms, level), ...share(extrasUp, level)])], upperLeft, upperRight, frame);
    return { left: upperLeft, right: upperRight, frontLeft };
  });
  return { ground: { left, right: [...right, ...tail] }, uppers };
}
