import type { Box, Tone } from "./boxes";

/** x, y, width, depth, bottom, top in metres, then the material. */
type Item = [number, number, number, number, number, number, Tone];

const bed = (x: number, y: number, w: number, d: number): Item[] => [
  [x, y, w, d, 0, 0.32, "wood"], [x + 0.06, y + 0.06, w - 0.12, d - 0.12, 0.32, 0.5, "white"],
  [x + 0.06, y + 0.06, w - 0.12, d * 0.58, 0.5, 0.56, "fabric"],
];

/** Placed by hand for the sample house only. It is decoration, not part of any test. */
const ITEMS: Item[] = [
  ...bed(0.85, 11, 1.8, 2.05), [0.25, 12.5, 0.45, 0.45, 0, 0.45, "wood"], [2.8, 12.5, 0.45, 0.45, 0, 0.45, "wood"],
  ...bed(5.55, 11.1, 1.85, 1.95), [4.9, 12.5, 0.45, 0.45, 0, 0.45, "wood"],
  // Guest lounge: a sofa and a side table.
  [0.2, 4.5, 0.85, 2.3, 0, 0.36, "fabric"], [0.2, 4.5, 0.25, 2.3, 0.36, 0.7, "fabric"], [2.7, 4.3, 0.5, 0.5, 0, 0.4, "wood"],
  // Lounge: a sofa against the side wall and a table.
  [6.6, 4.6, 0.85, 2.5, 0, 0.36, "fabric"], [7.2, 4.6, 0.25, 2.5, 0.36, 0.7, "fabric"], [5.35, 5.2, 0.75, 1.2, 0, 0.3, "wood"],
  // Kitchen counters.
  [6.9, 8.25, 0.6, 2, 0, 0.75, "white"], [5, 9.72, 1.85, 0.58, 0, 0.75, "white"],
  // Washroom.
  [0.2, 7.75, 0.75, 1.15, 0, 0.42, "white"], [3, 7.75, 0.35, 0.5, 0, 0.6, "white"],
];

export const FURNITURE: Box[] = ITEMS.map(([x, y, w, d, bottom, top, tone]) => ({ x: [x, x + w], y: [y, y + d], z: [bottom, top], tone }));
