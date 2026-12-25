import type { Room } from "@/core/contracts";
import { GEOMETRY_TOLERANCE } from "./constants";

/** An axis-aligned rectangle in plan coordinates. */
export interface Rect { x: number; y: number; w: number; d: number }

export interface Interval { from: number; to: number }

export const near = (a: number, b: number, tolerance = GEOMETRY_TOLERANCE) => Math.abs(a - b) < tolerance;

export const rectOf = ({ x, y, w, d }: Rect): Rect => ({ x, y, w, d });

export const rectCenter = (rect: Rect): [number, number] => [rect.x + rect.w / 2, rect.y + rect.d / 2];

export function containsPoint(rect: Rect, [px, py]: readonly [number, number], margin = 0): boolean {
  return px >= rect.x - margin && px <= rect.x + rect.w + margin && py >= rect.y - margin && py <= rect.y + rect.d + margin;
}

export function overlapArea(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const d = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y);
  return w > 0 && d > 0 ? w * d : 0;
}

/** The parts of `rect` not covered by `cut`, as up to four rectangles. */
export function subtractRect(rect: Rect, cut: Rect): Rect[] {
  if (overlapArea(rect, cut) <= GEOMETRY_TOLERANCE ** 2) return [rect];
  const left = Math.max(rect.x, cut.x), right = Math.min(rect.x + rect.w, cut.x + cut.w);
  const front = Math.max(rect.y, cut.y), back = Math.min(rect.y + rect.d, cut.y + cut.d);
  const parts: Rect[] = [
    { x: rect.x, y: rect.y, w: rect.w, d: front - rect.y },
    { x: rect.x, y: back, w: rect.w, d: rect.y + rect.d - back },
    { x: rect.x, y: front, w: left - rect.x, d: back - front },
    { x: right, y: front, w: rect.x + rect.w - right, d: back - front },
  ];
  return parts.filter((part) => part.w > GEOMETRY_TOLERANCE && part.d > GEOMETRY_TOLERANCE);
}

/** Every part of `rects` not covered by any of `cuts`. */
export function subtractAll(rects: Rect[], cuts: Rect[]): Rect[] {
  return cuts.reduce((remaining, cut) => remaining.flatMap((rect) => subtractRect(rect, cut)), rects);
}

/** Sorted, merged union of intervals. Touching intervals join. */
export function unionIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.from - b.from);
  const merged: Interval[] = [];
  for (const next of sorted) {
    const last = merged.at(-1);
    if (last && next.from <= last.to + GEOMETRY_TOLERANCE) last.to = Math.max(last.to, next.to);
    else merged.push({ ...next });
  }
  return merged;
}

export const roomsOnFloor = (rooms: Room[], floor: number) => rooms.filter((room) => room.floor === floor);

/** The wall two rooms on the same floor share, if any: its direction, line and extent. */
export interface SharedWall { axis: "x" | "y"; at: number; from: number; to: number }

export function sharedWall(a: Room, b: Room): SharedWall | null {
  if (a.floor !== b.floor) return null;
  const x = near(a.x + a.w, b.x) ? b.x : near(b.x + b.w, a.x) ? a.x : null;
  if (x !== null) {
    const from = Math.max(a.y, b.y), to = Math.min(a.y + a.d, b.y + b.d);
    if (to > from + GEOMETRY_TOLERANCE) return { axis: "y", at: x, from, to };
  }
  const y = near(a.y + a.d, b.y) ? b.y : near(b.y + b.d, a.y) ? a.y : null;
  if (y !== null) {
    const from = Math.max(a.x, b.x), to = Math.min(a.x + a.w, b.x + b.w);
    if (to > from + GEOMETRY_TOLERANCE) return { axis: "x", at: y, from, to };
  }
  return null;
}
