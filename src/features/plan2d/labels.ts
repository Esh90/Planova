import { formatFeet } from "@/ui/units";
import { type Piece, placeNear } from "./placing";
import type { Rect, SheetOpening, SheetRoom } from "./sheet";

export interface RoomLabel { x: number; y: number; name: string[]; size: string | null; nameHeight: number; sizeHeight: number }
interface TextSizes { name: number; size: number | null }

/** Letter widths in Outfit, compared with the height of the text. */
const NARROW_LETTERS = /[ijltfrI'’. ]/, WIDE_LETTERS = /[mwMW]/;
const nameWidth = (text: string) => [...text].reduce((sum, letter) => sum + (NARROW_LETTERS.test(letter) ? 0.32 : WIDE_LETTERS.test(letter) ? 0.85 : 0.58), 0);
const SIZE_LETTER = 0.42;
const LINE = 1.14;
const SMALLER = 0.82;
/** Space around the words, compared with the height of the name. */
const PADDING = 0.25;
/** A strip narrower than this, such as a small yard, gets no name. The list beside the plan and the size lines still show it. */
const MIN_ROOM = 0.9;

/** "Parents' bedroom" on two lines, split as evenly as possible. */
function twoLines(text: string): string[] {
  const words = text.split(" ");
  if (words.length < 2) return [text];
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  return splits.reduce((a, b) => (Math.max(...b.map((t) => t.length)) < Math.max(...a.map((t) => t.length)) ? b : a));
}

const BUILT_IN = new Set<Piece["kind"]>(["counter", "worktop", "fridge", "sink", "hob", "stairs"]);

/** Ways to leave out furniture: nothing, then one piece, then more, the least important first. The main piece, such as the bed, always stays. */
function choices(pieces: Piece[]): Piece[][] {
  const fixed = pieces.filter(({ kind }) => BUILT_IN.has(kind)), [main, ...rest] = pieces.filter(({ kind }) => !BUILT_IN.has(kind));
  const one = rest.map((_, i) => rest.filter((__, j) => j !== rest.length - 1 - i));
  const more = rest.map((_, i) => rest.slice(0, rest.length - 1 - i));
  return [rest, ...one, ...more].map((kept) => [...fixed, ...(main ? [main] : []), ...kept]);
}

/** The middle of the room, or of the wider side next to the parked cars. */
function middleBeside(room: Rect, cars: Rect[]): number {
  if (!cars.length) return room.x + room.w / 2;
  const from = Math.min(...cars.map(({ x }) => x)), to = Math.max(...cars.map(({ x, w }) => x + w));
  const end = room.x + room.w;
  return end - to > from - room.x ? (to + end) / 2 : (room.x + from) / 2;
}

/** Finds free floor for the room's name. A name is more useful than a plant, so furniture gives way. */
export function labelRoom({ room, inside }: SheetRoom, pieces: Piece[], cars: Rect[], openings: SheetOpening[], text: TextSizes): { label: RoomLabel | null; pieces: Piece[] } {
  const size = text.size === null ? null : `${formatFeet(room.w)} × ${formatFeet(room.d)}`;
  const layouts = [1, SMALLER].flatMap((scale) => [[room.label], twoLines(room.label)].map((name) => {
    const nameHeight = text.name * scale, sizeHeight = (text.size ?? 0) * scale;
    const w = Math.max(...name.map((line) => nameWidth(line) * nameHeight), (size?.length ?? 0) * sizeHeight * SIZE_LETTER) + nameHeight * PADDING * 2;
    return { name, size, nameHeight, sizeHeight, w, h: name.length * nameHeight * LINE + (size ? sizeHeight * LINE : 0) + nameHeight * PADDING };
  }));
  if (Math.min(inside.w, inside.h) < MIN_ROOM) return { label: null, pieces };
  const middle = { x: middleBeside(inside, cars), y: inside.y + inside.h / 2 };
  // A door may swing over free floor, but not over a name.
  const swings = openings.filter(({ kind }) => kind === "door").map(({ zones }) => zones[0]);
  const at = (box: Rect, { name, nameHeight, sizeHeight }: (typeof layouts)[number]): RoomLabel => ({ x: box.x + box.w / 2, y: box.y + (nameHeight * PADDING) / 2, name, size, nameHeight, sizeHeight });
  for (const kept of choices(pieces)) {
    for (const layout of layouts) {
      const box = placeNear(inside, layout, middle, [...swings, ...cars, ...kept.map((piece) => piece.box)]);
      if (box) return { label: at(box, layout), pieces: kept };
    }
  }
  const last = layouts[layouts.length - 1];
  return { label: at({ x: middle.x - last.w / 2, y: middle.y - last.h / 2, w: last.w, h: last.h }, last), pieces };
}
