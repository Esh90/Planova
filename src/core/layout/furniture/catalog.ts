/**
 * Furniture sizes in metres: width along the item's front, depth front to back, and height. These are
 * typical sizes we assume for a concept plan, not measurements of real products.
 */
export const FURNITURE = {
  doubleBed: { w: 1.6, d: 2.05, h: 0.55 },
  singleBed: { w: 1.0, d: 2.0, h: 0.55 },
  sideTable: { w: 0.45, d: 0.4, h: 0.55 },
  wardrobe: { w: 1.5, d: 0.6, h: 2.1 },
  smallWardrobe: { w: 1.0, d: 0.6, h: 2.1 },
  desk: { w: 1.1, d: 0.55, h: 0.75 },
  sofa: { w: 2.1, d: 0.9, h: 0.85 },
  loveseat: { w: 1.5, d: 0.85, h: 0.85 },
  armchair: { w: 0.85, d: 0.85, h: 0.85 },
  coffeeTable: { w: 1.0, d: 0.55, h: 0.42 },
  /** Height includes the TV on top, so the unit keeps clear of windows. */
  tvUnit: { w: 1.6, d: 0.4, h: 1.35 },
  diningTable: { w: 1.4, d: 0.85, h: 0.75 },
  counter: { w: 1.8, d: 0.6, h: 0.9 },
  fridge: { w: 0.7, d: 0.7, h: 1.8 },
  wc: { w: 0.4, d: 0.65, h: 0.75 },
  basin: { w: 0.55, d: 0.45, h: 0.85 },
  shower: { w: 0.9, d: 0.9, h: 0.05 },
  plant: { w: 0.45, d: 0.45, h: 1.1 },
  /** A large leafy plant in a pot, for living-room corners. */
  bigPlant: { w: 1.0, d: 1.0, h: 1.3 },
  prayerRug: { w: 0.7, d: 1.2, h: 0.01 },
  shelf: { w: 1.0, d: 0.4, h: 1.8 },
  /** A small table with two folding chairs, as one piece. */
  outdoorSet: { w: 1.85, d: 0.8, h: 0.86 },
  rug: { w: 2.0, d: 1.4, h: 0.01 },
} as const;

export type FurnitureKind = keyof typeof FURNITURE;

/** The low cabinet under the TV. */
export const TV_CABINET_HEIGHT = 0.5;

/** Space kept clear in front of every doorway, and how deep into the room it reaches. */
export const DOOR_CLEARANCE_DEPTH = 1.0;
export const DOOR_CLEARANCE_SIDE = 0.15;
/** Items taller than this keep out of the strip in front of windows. */
export const WINDOW_SAFE_HEIGHT = 1.0;
export const WINDOW_CLEARANCE_DEPTH = 0.6;
/** Gap kept between pieces, and between pieces and walls. */
export const FURNITURE_GAP = 0.05;
