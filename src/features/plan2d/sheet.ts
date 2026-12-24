import type { House, Opening, Room } from "@/core/contracts";
import { isOutdoor } from "./drawing";

/** Everything here is in sheet metres: x goes right, y goes down, and the road is at the bottom. */
export interface Rect { x: number; y: number; w: number; h: number }
export const SIDES = ["top", "right", "bottom", "left"] as const;
export type SheetSide = (typeof SIDES)[number];

/** Drawn wall thickness: a 9 inch outside wall and a 4.5 inch inside wall, the usual brick sizes. */
export const OUTER_WALL = 0.23;
export const INNER_WALL = 0.115;
/** Free depth in front of a door on the side it doesn't swing to, and around an open passage. */
const PASSAGE = 0.6;
const PROBE = 0.05;
const SAME = 0.02;

export interface SheetRoom extends Rect { room: Room; inside: Rect }
export interface SheetOpening {
  id: string; kind: Opening["kind"]; screen: Opening["screen"]; axis: Opening["axis"];
  /** The hole in the wall. */
  gap: Rect;
  outer: boolean;
  /** Towards the room a door opens into: 1 is down or right. */
  inward: 1 | -1;
  /** Floor that has to stay free. */
  zones: Rect[];
}
export interface Walls { outer: Rect[]; inner: Rect[] }
export interface Sheet { rooms: SheetRoom[]; openings: SheetOpening[]; walls: Walls }

export const overlaps = (a: Rect, b: Rect): boolean =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-6 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-6;
const holds = ({ x, y, w, h }: Rect, px: number, py: number) => px > x && px < x + w && py > y && py < y + h;
const turned = ({ x, y, w, h }: Rect): Rect => ({ x: y, y: x, w: h, h: w });

/** Sorted positions without near duplicates. */
export const steps = (values: number[]): number[] =>
  [...values].sort((a, b) => a - b).filter((value, i, all) => i === 0 || value - all[i - 1] > SAME);

/** Walls that run down the sheet. Neighbouring pieces are joined so the hatching has no seams. */
function standingWalls(rooms: Rect[]): Walls {
  const xs = steps(rooms.flatMap(({ x, w }) => [x, x + w])), ys = steps(rooms.flatMap(({ y, h }) => [y, y + h]));
  const roomAt = (i: number, j: number) => i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1 ? -1
    : rooms.findIndex((room) => holds(room, (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2));
  const kindAt = (i: number, j: number) => {
    const before = roomAt(i - 1, j), after = roomAt(i, j);
    return before === after ? null : before < 0 ? "outerAfter" : after < 0 ? "outerBefore" : "inner";
  };
  const enclosed = (i: number, j: number) => [roomAt(i - 1, j - 1), roomAt(i, j - 1), roomAt(i - 1, j), roomAt(i, j)].every((id) => id >= 0);
  const walls: Walls = { outer: [], inner: [] };
  xs.forEach((x, i) => {
    for (let j = 0; j < ys.length - 1; j++) {
      const kind = kindAt(i, j), start = j;
      if (!kind) continue;
      while (kindAt(i, j + 1) === kind) j++;
      if (kind === "inner") {
        const top = ys[start] - (enclosed(i, start) ? INNER_WALL / 2 : 0), bottom = ys[j + 1] + (enclosed(i, j + 1) ? INNER_WALL / 2 : 0);
        walls.inner.push({ x: x - INNER_WALL / 2, y: top, w: INNER_WALL, h: bottom - top });
      } else {
        // Where the house turns inwards, the wall runs on to fill the corner.
        const turns = (row: number) => roomAt(i - 1, row) >= 0 && roomAt(i, row) >= 0;
        const top = ys[start] - (turns(start - 1) ? OUTER_WALL : 0), bottom = ys[j + 1] + (turns(j + 1) ? OUTER_WALL : 0);
        walls.outer.push({ x: kind === "outerAfter" ? x : x - OUTER_WALL, y: top, w: OUTER_WALL, h: bottom - top });
      }
    }
  });
  return walls;
}

function wallsOf(rooms: Rect[]): Walls {
  const down = standingWalls(rooms), across = standingWalls(rooms.map(turned));
  return { outer: [...down.outer, ...across.outer.map(turned)], inner: [...down.inner, ...across.inner.map(turned)] };
}

/** The floor of a room between its walls. */
function insideOf(room: Rect, outer: Rect[]): Rect {
  const { x, y, w, h } = room, trim = OUTER_WALL + PROBE;
  const depth = (strip: Rect) => (outer.some((wall) => overlaps(wall, strip)) ? OUTER_WALL : INNER_WALL / 2);
  const left = depth({ x, y: y + trim, w: PROBE, h: h - trim * 2 }), right = depth({ x: x + w - PROBE, y: y + trim, w: PROBE, h: h - trim * 2 });
  const top = depth({ x: x + trim, y, w: w - trim * 2, h: PROBE }), bottom = depth({ x: x + trim, y: y + h - PROBE, w: w - trim * 2, h: PROBE });
  return { x: x + left, y: y + top, w: w - left - right, h: h - top - bottom };
}

function openingOnSheet(opening: Opening, served: Rect | undefined, plotDepth: number, outer: Rect[]): SheetOpening {
  const { id, kind, screen, axis, width } = opening;
  const flat = axis === "x";
  const cx = opening.center[0], cy = plotDepth - opening.center[1];
  const line = flat ? cy : cx, from = (flat ? cx : cy) - width / 2;
  const wallAt = (offset: number) => outer.some((wall) => holds(wall, flat ? cx : cx + offset, flat ? cy + offset : cy));
  const before = wallAt(-PROBE), after = wallAt(PROBE);
  const start = before ? line - OUTER_WALL : after ? line : line - INNER_WALL / 2;
  const depth = before || after ? OUTER_WALL : INNER_WALL;
  const across = (at: number, size: number): Rect => (flat ? { x: from, y: at, w: width, h: size } : { x: at, y: from, w: size, h: width });
  const middle = served ? (flat ? served.y + served.h / 2 : served.x + served.w / 2) : line + (before ? -1 : 1);
  const inward = middle >= line ? 1 : -1;
  const beyond = (direction: 1 | -1, size: number) => across(direction > 0 ? start + depth : start - size, size);
  const zones = kind === "window" ? [] : [beyond(inward, kind === "door" ? width : PASSAGE), beyond(inward > 0 ? -1 : 1, PASSAGE)];
  return { id, kind, screen, axis, gap: across(start, depth), outer: before || after, inward, zones };
}

export function sheetOf(house: House, floor: number): Sheet {
  const depth = house.plot.depth;
  const place = (room: Room): Rect => ({ x: room.x, y: depth - room.y - room.d, w: room.w, h: room.d });
  const rooms = house.rooms.filter((room) => room.floor === floor);
  const walls = wallsOf(rooms.filter((room) => !isOutdoor(room)).map(place));
  const boxes = rooms.map(place);
  return {
    walls,
    rooms: rooms.map((room, i) => ({ room, ...boxes[i], inside: isOutdoor(room) ? boxes[i] : insideOf(boxes[i], walls.outer) })),
    openings: house.openings.filter((opening) => opening.floor === floor)
      .map((opening) => openingOnSheet(opening, boxes[rooms.findIndex(({ id }) => id === opening.between[1])], depth, walls.outer)),
  };
}
