import { isOutdoor } from "./drawing";
import { type Sheet, steps } from "./sheet";

/** A row of size marks. `line` counts outwards from the plot, and `whole` measures the plot itself. */
export interface Chain { side: "top" | "left" | "right"; line: number; marks: number[]; whole: boolean }

const NEAR = 0.05;

/** The size lines around the plan: windows and rooms along the back, rooms down both sides, then the whole plot. */
export function chainsOf({ rooms, openings }: Sheet, plot: { width: number; depth: number }): Chain[] {
  const indoor = rooms.filter(({ room }) => !isOutdoor(room));
  if (!indoor.length) return [];
  const top = Math.min(...indoor.map(({ y }) => y)), bottom = Math.max(...indoor.map(({ y, h }) => y + h));
  const left = Math.min(...indoor.map(({ x }) => x)), right = Math.max(...indoor.map(({ x, w }) => x + w));
  const along = indoor.filter(({ y }) => Math.abs(y - top) < NEAR).flatMap(({ x, w }) => [x, x + w]);
  const holes = openings.filter(({ gap, axis, outer }) => outer && axis === "x" && Math.abs(gap.y - top) < NEAR).flatMap(({ gap }) => [gap.x, gap.x + gap.w]);
  const down = (touches: (room: (typeof rooms)[number]) => boolean) => steps(rooms.filter(touches).flatMap(({ y, h }) => [y, y + h]));
  const rightSide = down(({ x, w }) => Math.abs(x + w - right) < NEAR);
  const rows: { side: Chain["side"]; marks: number[]; whole?: boolean }[] = [
    ...(holes.length ? [{ side: "top" as const, marks: steps([Math.min(...along), ...holes, Math.max(...along)]) }] : []),
    { side: "top", marks: steps(along) },
    { side: "top", marks: [0, plot.width], whole: true },
    { side: "left", marks: down(({ x }) => Math.abs(x - left) < NEAR) },
    { side: "left", marks: [0, plot.depth], whole: true },
    { side: "right", marks: rightSide },
    // The whole house, unless one room already spans it.
    ...(rightSide.length > 2 ? [{ side: "right" as const, marks: [top, bottom] }] : []),
  ];
  const lines = { top: 0, left: 0, right: 0 };
  return rows.map(({ side, marks, whole = false }) => ({ side, marks, whole, line: lines[side]++ }));
}
