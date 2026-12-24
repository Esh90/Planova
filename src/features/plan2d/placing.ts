import { overlaps, type Rect, type SheetOpening, type SheetSide, SIDES } from "./sheet";

export type FurnitureKind =
  | "bed" | "sharedBed" | "wardrobe" | "desk" | "sofa" | "coffeeTable" | "dining" | "tv" | "plant" | "shelf"
  | "counter" | "worktop" | "fridge" | "sink" | "hob" | "shower" | "toilet" | "basin" | "stairs";

/** One piece of furniture. Its back stands against `side`, and `width` runs along that wall. */
export interface Piece { kind: FurnitureKind; side: SheetSide; box: Rect; width: number; depth: number; front?: Rect }

export interface Wish {
  kind: FurnitureKind;
  /** Widths to try, best first. */
  widths: number[];
  depth: number;
  /** Free floor needed in front, to walk past or sit down. */
  front: number;
  spot: "middle" | "corner";
  /** Too tall to stand in front of a window. */
  tall?: boolean;
  /** Where to stand in relation to the first sofa. */
  toSofa?: "beside" | "opposite";
}

const STEP = 0.05;
const WALL_GAP = 0.04;
/** Penalties, compared with standing one wall length away from the ideal spot. */
const WINDOW_BEHIND = 0.6;
const OPENING_ON_WALL = 0.25;
const WRONG_SIDE = 3;

const OPPOSITE: Record<SheetSide, SheetSide> = { top: "bottom", bottom: "top", left: "right", right: "left" };
export const isFlat = (side: SheetSide): boolean => side === "top" || side === "bottom";

/** A box against one wall, starting `offset` along it and `out` metres away from it. */
export function against(room: Rect, side: SheetSide, offset: number, width: number, depth: number, out = 0): Rect {
  if (isFlat(side)) return { x: room.x + offset, y: side === "top" ? room.y + out : room.y + room.h - out - depth, w: width, h: depth };
  return { x: side === "left" ? room.x + out : room.x + room.w - out - depth, y: room.y + offset, w: depth, h: width };
}

const fits = (box: Rect, room: Rect) =>
  box.x >= room.x - 1e-6 && box.y >= room.y - 1e-6 && box.x + box.w <= room.x + room.w + 1e-6 && box.y + box.h <= room.y + room.h + 1e-6;

/** Is this spot free of doors, other furniture and the floor they need? */
export const isFree = (box: Rect, front: Rect | undefined, zones: Rect[], placed: Piece[]): boolean =>
  !zones.some((zone) => overlaps(zone, box)) &&
  !placed.some((piece) => overlaps(piece.box, box) || (piece.front && overlaps(piece.front, box)) || (front && overlaps(piece.box, front)));

const grown = ({ x, y, w, h }: Rect, by: number): Rect => ({ x: x - by, y: y - by, w: w + by * 2, h: h + by * 2 });

/** Openings in the wall behind one side of a room. */
const onSide = (room: Rect, side: SheetSide, openings: SheetOpening[]) => {
  const wall = against(room, side, 0, isFlat(side) ? room.w : room.h, 0.1, -0.1);
  return openings.filter(({ gap }) => overlaps(gap, wall));
};

/** The best free place along the walls, or null when the piece doesn't fit. */
export function placeByWall(room: Rect, wish: Wish, openings: SheetOpening[], placed: Piece[]): Piece | null {
  const zones = openings.flatMap((opening) => opening.zones);
  const sofa = placed.find(({ kind }) => kind === "sofa");
  for (const width of wish.widths) {
    let best: { piece: Piece; score: number } | null = null;
    for (const side of SIDES) {
      const length = isFlat(side) ? room.w : room.h, spare = length - width;
      const behind = onSide(room, side, openings);
      const wrongSide = sofa && wish.toSofa && (wish.toSofa === "opposite" ? side !== OPPOSITE[sofa.side] : isFlat(side) === isFlat(sofa.side));
      const count = Math.max(0, Math.floor(spare / STEP + 1e-6));
      if (spare < 0) continue;
      for (let i = 0; i <= count + 1; i++) {
        const offset = i > count ? spare : i * STEP;
        const box = against(room, side, offset, width, wish.depth, WALL_GAP);
        const front = wish.front ? against(room, side, offset, width, wish.front, WALL_GAP + wish.depth) : undefined;
        if (!fits(box, room) || (front && !fits(front, room)) || !isFree(box, front, zones, placed)) continue;
        const window = behind.some(({ kind, gap }) => kind === "window" && overlaps(gap, grown(box, 0.2)));
        if (window && wish.tall) continue;
        const away = wish.spot === "middle" ? Math.abs(offset - spare / 2) : Math.min(offset, spare - offset);
        const score = away / length + (window ? WINDOW_BEHIND : 0) + behind.length * OPENING_ON_WALL + (wrongSide ? WRONG_SIDE : 0);
        if (!best || score < best.score - 1e-6) best = { score, piece: { kind: wish.kind, side, box, width, depth: wish.depth, front } };
      }
    }
    if (best) return best.piece;
  }
  return null;
}

/** The free place for a box in the middle of a room that lies closest to a point. */
export function placeNear(room: Rect, size: { w: number; h: number }, target: { x: number; y: number }, blocked: Rect[]): Rect | null {
  let best: { box: Rect; away: number } | null = null;
  for (let x = room.x; x + size.w <= room.x + room.w + 1e-6; x += STEP) {
    for (let y = room.y; y + size.h <= room.y + room.h + 1e-6; y += STEP) {
      const box = { x, y, ...size };
      const away = Math.hypot(x + size.w / 2 - target.x, y + size.h / 2 - target.y);
      if ((!best || away < best.away) && !blocked.some((other) => overlaps(other, box))) best = { box, away };
    }
  }
  return best?.box ?? null;
}
