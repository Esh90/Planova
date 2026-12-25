import type { Vec3 } from "@/core/contracts";

/** A route measured once, so any distance along it can be turned into a position and heading. */
export interface MeasuredPath { points: Vec3[]; lengths: number[]; total: number }

export function measurePath(points: Vec3[]): MeasuredPath {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  return { points, lengths, total: lengths.reduce((a, b) => a + b, 0) };
}

/** Where a walker is after `distance` metres, in plan coordinates, and which way it faces in plan. */
export function pointAt(path: MeasuredPath, distance: number): { position: Vec3; heading: [number, number] } {
  const { points, lengths } = path;
  if (points.length === 1) return { position: points[0], heading: [0, 1] };
  let left = Math.max(0, distance);
  for (let i = 0; i < lengths.length; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const length = lengths[i];
    if (left <= length || i === lengths.length - 1) {
      const t = length > 0 ? Math.min(1, left / length) : 1;
      const heading: [number, number] = length > 0 ? [(b[0] - a[0]) / length, (b[1] - a[1]) / length] : [0, 1];
      return { position: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], heading };
    }
    left -= length;
  }
  return { position: points[points.length - 1], heading: [0, 1] };
}
