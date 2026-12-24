import type { LngLat } from "@/features/map/geo";

export interface Camera { center: LngLat; zoom: number; pitch: number; bearing: number }
/** A camera position and how far down the section (0 to 1) it is reached. */
export interface Stop extends Camera { at: number }

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const ease = (share: number) => share * share * (3 - 2 * share);

/** Fades something in and out: 1 between `from` and `to`, 0 further than `soft` outside them. */
export const presence = (progress: number, from: number, to: number, soft = 0.07) =>
  clamp(Math.min((progress - from) / soft, (to - progress) / soft) + 1);

/** Where the camera is for a scroll position. It slows down near each stop. */
export function cameraAt(stops: Stop[], progress: number): Camera {
  const next = stops.findIndex(({ at }) => at >= progress);
  if (next === 0) return stops[0];
  if (next === -1) return stops[stops.length - 1];
  const a = stops[next - 1], b = stops[next];
  const share = ease((progress - a.at) / (b.at - a.at));
  // Distance on screen doubles with each zoom level, so the centre has to settle before the zoom does.
  const span = b.zoom - a.zoom;
  const travel = Math.abs(span) < 0.01 ? share : (1 - 2 ** (-span * share)) / (1 - 2 ** -span);
  return {
    center: [mix(a.center[0], b.center[0], travel), mix(a.center[1], b.center[1], travel)],
    zoom: mix(a.zoom, b.zoom, share), pitch: mix(a.pitch, b.pitch, share), bearing: mix(a.bearing, b.bearing, share),
  };
}

/** The first part of a line, so it can be drawn as you scroll. */
export function partOfLine(line: LngLat[], share: number): LngLat[] {
  const reached = clamp(share) * (line.length - 1);
  const whole = Math.floor(reached);
  if (whole >= line.length - 1) return line;
  const [a, b] = [line[whole], line[whole + 1]];
  return [...line.slice(0, whole + 1), [mix(a[0], b[0], reached - whole), mix(a[1], b[1], reached - whole)]];
}
