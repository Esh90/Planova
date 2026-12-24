import type { House, Room, Vec2 } from "@/core/contracts";
import { isOutdoor } from "@/features/plan2d/drawing";

type Span = [number, number];
export interface Wall { x: Span; y: Span; window: boolean }

const HALF_WALL = 0.08;
const EDGE = 0.001;

const subtract = (spans: Span[], [from, to]: Span): Span[] => spans.flatMap(([a, b]): Span[] =>
  (to <= a || from >= b ? [[a, b]] : [[a, from], [to, b]] as Span[])).filter(([a, b]) => b - a > EDGE);

function merge(spans: Span[]): Span[] {
  const merged: Span[] = [];
  for (const [a, b] of [...spans].sort((one, two) => one[0] - two[0])) {
    const last = merged.at(-1);
    if (last && a <= last[1] + EDGE) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  return merged;
}

/** Wall lines by position: rooms that share a wall share one line. */
function wallLines(rooms: Room[], axis: "x" | "y"): Map<number, Span[]> {
  const lines = new Map<number, Span[]>();
  for (const { x, y, w, d } of rooms) {
    const [start, length, ...ends] = axis === "x" ? [x, w, y, y + d] : [y, d, x, x + w];
    for (const end of ends) {
      const key = Number(end.toFixed(3));
      lines.set(key, merge([...(lines.get(key) ?? []), [start, start + length]]));
    }
  }
  return lines;
}

/** The walls of one floor seen from above, with gaps for doors. No two overlap. */
export function wallsOf(house: House, floor = 0): Wall[] {
  const rooms = house.rooms.filter((room) => room.floor === floor && !isOutdoor(room));
  const openings = house.openings.filter((opening) => opening.floor === floor);
  const across = wallLines(rooms, "x"), along = wallLines(rooms, "y");
  const walls: Wall[] = [];
  const add = (axis: "x" | "y", at: number, whole: Span[]) => {
    const thick: Span = [at - HALF_WALL, at + HALF_WALL];
    const wall = (span: Span, window: boolean): Wall => (axis === "x" ? { x: span, y: thick, window } : { x: thick, y: span, window });
    let solid = whole;
    for (const { kind, center, width, axis: line } of openings) {
      const [position, middle] = line === "x" ? [center[1], center[0]] : center;
      if (line !== axis || Math.abs(position - at) > HALF_WALL) continue;
      const gap: Span = [middle - width / 2, middle + width / 2];
      solid = subtract(solid, gap);
      if (kind === "window") walls.push(wall(gap, true));
    }
    for (const span of solid) walls.push(wall(span, false));
  };
  for (const [at, spans] of across) add("x", at, merge(spans.map(([a, b]) => [a - HALF_WALL, b + HALF_WALL])));
  for (const [at, spans] of along) {
    const crossings = [...across].filter(([, covered]) => covered.some(([a, b]) => at >= a - EDGE && at <= b + EDGE));
    add("y", at, crossings.reduce((rest, [y]) => subtract(rest, [y - HALF_WALL, y + HALF_WALL]), spans));
  }
  return walls;
}

export const cornersOf = ({ x, y }: Pick<Wall, "x" | "y">): Vec2[] => [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]];
