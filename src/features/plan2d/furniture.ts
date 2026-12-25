import type { Room } from "@/core/contracts";
import { against, type FurnitureKind, isFlat, isFree, type Piece, placeByWall, placeNear, type Wish } from "./placing";
import { overlaps, type Rect, type SheetOpening, type SheetRoom, type SheetSide } from "./sheet";

/** Everyday furniture sizes in metres. They show the scale of a room and are not part of the design. */
const BEDSIDE = 0.44;
const bed = (kind: FurnitureKind, width: number): Wish => ({ kind, widths: [width + BEDSIDE * 2, width], depth: 2, front: 0.45, spot: "middle" });
const WARDROBE: Wish = { kind: "wardrobe", widths: [1.5, 1.2, 0.9], depth: 0.58, front: 0.45, spot: "corner", tall: true };
const DESK: Wish = { kind: "desk", widths: [1.2, 1], depth: 0.85, front: 0, spot: "corner" };
const sofa = (widths: number[], toSofa?: Wish["toSofa"], spot: Wish["spot"] = "middle"): Wish => ({ kind: "sofa", widths, depth: 0.85, front: 0.35, spot, toSofa });
const PLANT: Wish = { kind: "plant", widths: [0.5], depth: 0.5, front: 0, spot: "corner" };
const TV: Wish = { kind: "tv", widths: [1.2, 0.85], depth: 0.3, front: 0.3, spot: "middle", toSofa: "opposite" };

const SHELF: Wish = { kind: "shelf", widths: [1.8, 1.2, 0.8], depth: 0.4, front: 0.4, spot: "corner", tall: true };

const WISHES: Partial<Record<Room["type"], Wish[]>> = {
  guestLounge: [sofa([2.1, 1.55]), sofa([1.55, 0.9], "beside"), PLANT],
  store: [SHELF],
  terrace: [PLANT, PLANT],
  washroom: [
    { kind: "shower", widths: [1.2, 0.9], depth: 0.9, front: 0, spot: "corner", tall: true },
    { kind: "toilet", widths: [0.44], depth: 0.7, front: 0.3, spot: "corner" },
    { kind: "basin", widths: [0.64, 0.5], depth: 0.46, front: 0.3, spot: "corner" },
  ],
};

/** With the sofa in a corner there may be space for a dining table too. */
const LOUNGE_WITH_DINING = [sofa([2.1, 1.55], undefined, "corner"), TV, PLANT];
const LOUNGE = [sofa([2.1, 1.55]), TV, PLANT];

/** Rooms asked for by name share one type, so their label says what goes in them. Spare rooms stay empty. */
const NAMED: [RegExp, Wish[]][] = [
  [/study|library|office/i, [DESK, SHELF]],
  [/gym/i, [SHELF, PLANT]],
  [/tv|media/i, LOUNGE],
  [/play/i, [SHELF, PLANT]],
];

const SHARED = /parent|master|couple/i;
const wishesFor = ({ type, label }: Room): Wish[] =>
  type === "bedroom" ? [SHARED.test(label) ? bed("sharedBed", 1.6) : bed("bed", 1.4), WARDROBE, DESK] : type === "lounge" ? LOUNGE
    : type === "room" ? NAMED.find(([words]) => words.test(label))?.[1] ?? [] : WISHES[type] ?? [];

const COFFEE = { width: 0.85, depth: 0.55, gap: 0.42 };
const DINING = 1.5;
/** A lounge smaller than this has no space for a dining table too, in square metres. */
const DINING_MIN_AREA = 14;

/** A coffee table in front of the first sofa. */
function coffeeTable(room: Rect, placed: Piece[], zones: Rect[]): Piece | null {
  const first = placed.find(({ kind }) => kind === "sofa");
  if (!first) return null;
  const offset = (isFlat(first.side) ? first.box.x - room.x : first.box.y - room.y) + (first.width - COFFEE.width) / 2;
  const box = against(room, first.side, offset, COFFEE.width, COFFEE.depth, first.depth + COFFEE.gap);
  const others = placed.filter((piece) => piece !== first);
  return isFree(box, undefined, zones, others) ? { kind: "coffeeTable", side: first.side, box, width: COFFEE.width, depth: COFFEE.depth } : null;
}

const COUNTER = 0.6;
const LONGEST_COUNTER = 3.2;
const SHORTEST_COUNTER = 1.2;

/** An L of counters in the corner with the most free wall. */
function kitchen(room: Rect, openings: SheetOpening[]): Piece[] {
  const zones = openings.flatMap((opening) => opening.zones);
  const arm = (side: SheetSide, fromEnd: boolean) => {
    const length = isFlat(side) ? room.w : room.h;
    for (let size = Math.min(length, LONGEST_COUNTER); size > COUNTER; size -= 0.05) {
      const box = against(room, side, fromEnd ? length - size : 0, size, COUNTER);
      if (!zones.some((zone) => overlaps(zone, box))) return { side, size, fromEnd, length };
    }
    return { side, size: 0, fromEnd, length };
  };
  const corners = (["top", "bottom"] as const).flatMap((flat) => (["right", "left"] as const).map((tall) => [arm(flat, tall === "right"), arm(tall, flat === "bottom")] as const));
  const [main, second] = corners.reduce((a, b) => (b[0].size + b[1].size > a[0].size + a[1].size + 1e-6 ? b : a));
  const arms = [main, second].filter(({ size }) => size >= SHORTEST_COUNTER);
  /** `along` is measured from the corner. */
  const piece = (kind: FurnitureKind, { side, fromEnd, length }: typeof main, along: number, width: number): Piece =>
    ({ kind, side, width, depth: COUNTER, box: against(room, side, fromEnd ? length - along - width : along, width, COUNTER) });
  if (!arms.length) return [];
  const [sinkArm, hobArm] = [arms[0], arms.at(-1) ?? arms[0]];
  const middle = (size: number) => Math.max(COUNTER, (size - COUNTER * 2) / 2 + COUNTER - 0.36);
  return [
    ...arms.map((a) => piece("counter", a, 0, a.size)), ...arms.map((a) => piece("worktop", a, 0, a.size)),
    piece("fridge", sinkArm, sinkArm.size - COUNTER, COUNTER),
    ...(sinkArm.size >= COUNTER * 3 ? [piece("sink", sinkArm, middle(sinkArm.size), 0.72)] : []),
    ...(hobArm !== sinkArm ? [piece("hob", hobArm, Math.min(hobArm.size - COUNTER, COUNTER + 0.3), COUNTER)] : []),
  ];
}

function placeAll(inside: Rect, wishes: Wish[], openings: SheetOpening[]): Piece[] {
  const placed: Piece[] = [];
  for (const wish of wishes) {
    const piece = placeByWall(inside, wish, openings, placed);
    if (piece) placed.push(piece);
  }
  const table = coffeeTable(inside, placed, openings.flatMap(({ zones }) => zones));
  return table ? [...placed, table] : placed;
}

/** A dining table as near to the kitchen as possible, or null when the lounge is too full. */
function loungeWithDining(inside: Rect, openings: SheetOpening[], kitchenAt: { x: number; y: number }): Piece[] | null {
  if (inside.w * inside.h < DINING_MIN_AREA) return null;
  const placed = placeAll(inside, LOUNGE_WITH_DINING, openings);
  const box = placeNear(inside, { w: DINING, h: DINING }, kitchenAt, [...openings.flatMap(({ zones }) => zones), ...placed.map((piece) => piece.box)]);
  if (!box) return null;
  const [main, ...rest] = placed;
  return [main, { kind: "dining", side: "top", box, width: DINING, depth: DINING }, ...rest];
}

/** Furniture for one room, most important first. Doors and passages always stay free. */
export function furnish({ room, inside }: SheetRoom, openings: SheetOpening[], kitchenAt?: { x: number; y: number }): Piece[] {
  if (room.type === "kitchen") return kitchen(inside, openings);
  if (room.type === "stairs") return [{ kind: "stairs", side: inside.w > inside.h ? "left" : "top", box: inside, width: Math.min(inside.w, inside.h), depth: Math.max(inside.w, inside.h) }];
  const dining = room.type === "lounge" && kitchenAt && loungeWithDining(inside, openings, kitchenAt);
  return dining || placeAll(inside, wishesFor(room), openings);
}
