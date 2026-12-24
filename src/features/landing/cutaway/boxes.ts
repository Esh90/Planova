import type { House, Room } from "@/core/contracts";
import { isOutdoor } from "@/features/plan2d/drawing";

export type Tone = "wall" | "glass" | "wood" | "fabric" | "white" | "slab" | "neighbour";
export interface Box { x: [number, number]; y: [number, number]; z: [number, number]; tone: Tone }
type Span = [number, number];

const HALF_WALL = 0.08;
/** Walls are cut low, like an architect's model, so every room can be seen. */
const CUT_HEIGHT = 0.9;
const GLASS_FROM = 0.4;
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

/** Low walls for one floor, with gaps for doors and glass for windows. No two boxes overlap. */
export function wallBoxes(house: House, floor = 0): Box[] {
  const rooms = house.rooms.filter((room) => room.floor === floor && !isOutdoor(room));
  const openings = house.openings.filter((opening) => opening.floor === floor);
  const across = wallLines(rooms, "x"), along = wallLines(rooms, "y");
  const boxes: Box[] = [];
  const add = (axis: "x" | "y", at: number, whole: Span[]) => {
    const thick: Span = [at - HALF_WALL, at + HALF_WALL];
    const box = (span: Span, z: Span, tone: Tone): Box => (axis === "x" ? { x: span, y: thick, z, tone } : { x: thick, y: span, z, tone });
    let solid = whole;
    for (const { kind, center, width, axis: line } of openings) {
      const [position, middle] = line === "x" ? [center[1], center[0]] : center;
      if (line !== axis || Math.abs(position - at) > HALF_WALL) continue;
      const gap: Span = [middle - width / 2, middle + width / 2];
      solid = subtract(solid, gap);
      if (kind === "window") boxes.push(box(gap, [0, GLASS_FROM], "wall"), box(gap, [GLASS_FROM, CUT_HEIGHT], "glass"));
    }
    for (const span of solid) boxes.push(box(span, [0, CUT_HEIGHT], "wall"));
  };
  for (const [at, spans] of across) add("x", at, merge(spans.map(([a, b]) => [a - HALF_WALL, b + HALF_WALL])));
  for (const [at, spans] of along) {
    const crossings = [...across].filter(([, covered]) => covered.some(([a, b]) => at >= a - EDGE && at <= b + EDGE));
    add("y", at, crossings.reduce((rest, [y]) => subtract(rest, [y - HALF_WALL, y + HALF_WALL]), spans));
  }
  return boxes;
}

const isBehind = (a: Box, b: Box) => a.x[0] >= b.x[1] - EDGE || a.y[0] >= b.y[1] - EDGE || a.z[1] <= b.z[0] + EDGE;

/** Far to near, seen from the front left corner above, so each box is drawn over what it hides. */
export function backToFront(boxes: Box[]): Box[] {
  const sorted: Box[] = [];
  const seen = new Set<Box>();
  const visit = (box: Box) => {
    if (seen.has(box)) return;
    seen.add(box);
    for (const other of boxes) if (other !== box && isBehind(other, box) && !isBehind(box, other)) visit(other);
    sorted.push(box);
  };
  boxes.forEach(visit);
  return sorted;
}
