import type { House } from "@/core/contracts";
import { near } from "@/core/geometry";
import type { FurnitureItem } from "@/core/layout/furniture";
import type { Part } from "./parts";

const box = (surface: Part["surface"], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Part =>
  ({ surface, min: [x0, y0, z0], max: [x1, y1, z1] });

/** Kitchen sizes in metres, typical of fitted kitchens: our own design choices. */
const K = {
  plinth: 0.1, recess: 0.06, worktop: 0.04, door: 0.6, groove: 0.004,
  splash: 0.6, wallFrom: 1.5, wallTo: 2.2, wallDepth: 0.35, upstand: 0.1,
};

/** Door fronts across a run, with a fine groove between doors and a slim bar handle on each. */
function fronts(w: number, z: number, bottom: number, top: number, handleAt: number): Part[] {
  const count = Math.max(1, Math.round(w / K.door));
  const width = w / count;
  return Array.from({ length: count }, (_, i) => {
    const left = -w / 2 + i * width;
    const mid = left + width / 2;
    return [
      ...(i > 0 ? [box("frame", left - K.groove, bottom + 0.02, z, left + K.groove, top - 0.02, z + 0.008)] : []),
      box("metal", mid - 0.12, handleAt, z, mid + 0.12, handleAt + 0.015, z + 0.025),
    ];
  }).flat();
}

/**
 * A fitted kitchen run: plinth, wooden base units, a stone worktop with a sink and a hob, a tiled
 * splashback, and wall units with a strip light under them unless a window is in the way.
 */
export function kitchenRun(w: number, d: number, h: number, wallUnits: boolean): Part[] {
  const front = d / 2;
  const top = h - K.worktop;
  const sink = -w / 4;
  const hob = w / 4;
  const parts: Part[] = [
    box("frame", -w / 2, 0, -front, w / 2, K.plinth, front - K.recess),
    box("accent", -w / 2, K.plinth, -front, w / 2, top, front - 0.02),
    ...fronts(w, front - 0.02, K.plinth, top, top - 0.09),
    box("marble", -w / 2, top, -front, w / 2, h, front + 0.01),
    box("appliance", sink - 0.28, h, -0.2, sink + 0.28, h + 0.003, 0.18),
    box("metal", sink - 0.015, h, -front + 0.04, sink + 0.015, h + 0.28, -front + 0.07),
    box("metal", sink - 0.015, h + 0.25, -front + 0.04, sink + 0.015, h + 0.28, -0.05),
  ];
  if (w >= 1.4) parts.push(box("frame", hob - 0.3, h, -0.22, hob + 0.3, h + 0.006, 0.2));
  if (!wallUnits) return [...parts, box("ceramic", -w / 2, h, -front, w / 2, h + K.upstand, -front + 0.015)];
  const unitFront = -front + K.wallDepth;
  return [
    ...parts,
    box("ceramic", -w / 2, h, -front, w / 2, K.wallFrom, -front + 0.015),
    box("accent", -w / 2, K.wallFrom, -front, w / 2, K.wallTo, unitFront),
    ...fronts(w, unitFront, K.wallFrom, K.wallTo, K.wallFrom + 0.06),
    box("glow", -w / 2 + 0.05, K.wallFrom - 0.012, unitFront - 0.1, w / 2 - 0.05, K.wallFrom, unitFront - 0.05),
  ];
}

/** A tall fridge with its freezer door, a door line and a long handle. */
export function fridgeParts(w: number, d: number, h: number): Part[] {
  const front = d / 2;
  return [
    box("appliance", -w / 2, 0, -front, w / 2, h, front),
    box("frame", -w / 2 + 0.02, h * 0.62, front, w / 2 - 0.02, h * 0.62 + 0.008, front + 0.005),
    box("metal", w / 2 - 0.08, h * 0.25, front, w / 2 - 0.06, h * 0.58, front + 0.03),
    box("metal", w / 2 - 0.08, h * 0.66, front, w / 2 - 0.06, h * 0.85, front + 0.03),
  ];
}

/** True if a window sits in the wall behind a piece, where wall units would block it. */
export function windowBehind(house: House, item: FurnitureItem): boolean {
  const back = { front: item.y + item.d, back: item.y, left: item.x + item.w, right: item.x }[item.facing];
  const along = item.facing === "front" || item.facing === "back";
  const [from, to] = along ? [item.x, item.x + item.w] : [item.y, item.y + item.d];
  return house.openings.some((o) => o.kind === "window" && o.floor === item.floor && o.axis === (along ? "x" : "y")
    && near(o.axis === "x" ? o.center[1] : o.center[0], back, 0.35)
    && Math.abs((o.axis === "x" ? o.center[0] : o.center[1]) - (from + to) / 2) < (to - from + o.width) / 2);
}
