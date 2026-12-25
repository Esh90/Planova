import type { House, RoomType } from "@/core/contracts";

/**
 * Layout sizes in metres. These are our own design assumptions for concept plans, not building
 * regulations, and the app says so wherever they matter.
 */

/** Smallest short side and floor area we allow for each room type. */
export const MIN_ROOM: Record<RoomType, { side: number; area: number }> = {
  porch: { side: 2.4, area: 6 },
  guestLounge: { side: 2.7, area: 8.5 },
  lounge: { side: 3.0, area: 10 },
  hall: { side: 1.0, area: 1 },
  kitchen: { side: 1.8, area: 5 },
  bedroom: { side: 2.7, area: 8 },
  washroom: { side: 1.2, area: 2.2 },
  stairs: { side: 0.8, area: 2 },
  terrace: { side: 1.2, area: 2 },
  yard: { side: 0.3, area: 0.5 },
  prayer: { side: 1.8, area: 3.5 },
  store: { side: 1.0, area: 1.5 },
  room: { side: 2.4, area: 6 },
};

/** Depth each stacked room would like, before spare depth is shared out. */
export const PREFERRED_DEPTH: Partial<Record<RoomType, number>> = {
  bedroom: 3.6, washroom: 1.8, kitchen: 2.6, store: 1.5, prayer: 2.0, lounge: 2.4, room: 3.0,
};

/** Deepest each stacked room may grow. Spare depth beyond this becomes a family lounge or store. */
export const MAX_DEPTH: Partial<Record<RoomType, number>> = {
  bedroom: 4.8, washroom: 2.4, kitchen: 3.6, store: 3, prayer: 3, lounge: 5.5, terrace: 6, room: 4.5,
};

export const HALL_WIDTH = 1.2;
export const FRONT_BAND_DEPTH = 4.1;
export const YARD_DEPTH = 0.9;
/** Porch depth without a car, and the depth we aim for with one: a sedan plus clearance. */
export const PORCH_DEPTH = 2.4;
export const PORCH_DEPTH_WITH_CAR = 5.4;
/** Plots at least this wide use the wide template. */
export const WIDE_PLOT = 9.5;
/** Plots narrower than this get no separate guest lounge unless the family asks for one. */
export const GUEST_LOUNGE_MIN_PLOT = 7;

/** Openings in metres. */
export const DOOR_WIDTH = 0.9;
export const INNER_DOOR_WIDTH = 0.8;
export const OPEN_PASSAGE_WIDTH = 1.1;
export const KITCHEN_OPENING_MAX = 2.4;
export const WINDOW_MAX = 1.8;
export const WINDOW_SILL = 0.75;
export const WINDOW_HEAD = 2.35;
export const DOOR_HEAD = 2.2;
/** Doors keep this far from room corners. */
export const DOOR_CORNER_GAP = 0.15;
/** Width kept clear along the lounge's right wall for a future stair. */
export const STAIR_ZONE = 1.1;
export const STOREY_HEIGHT = 3.2;

export const STYLE_FINISHES: Record<string, House["finishes"]> = {
  "warm-minimal": { style: "warm-minimal", wall: "warm-white", floor: "marble", accent: "walnut" },
  modern: { style: "modern", wall: "white", floor: "marble", accent: "teak" },
  classic: { style: "classic", wall: "cream", floor: "marble", accent: "teak" },
  mediterranean: { style: "mediterranean", wall: "cream", floor: "terrazzo", accent: "teak" },
  industrial: { style: "industrial", wall: "grey", floor: "concrete", accent: "black" },
  "contemporary-dark": { style: "contemporary-dark", wall: "white", floor: "wood", accent: "walnut" },
};

export const PRIVACY: Record<RoomType, "public" | "family" | "private"> = {
  porch: "public", guestLounge: "public", lounge: "family", hall: "family", kitchen: "family", bedroom: "private",
  washroom: "family", stairs: "family", terrace: "family", yard: "family", prayer: "family", store: "family", room: "family",
};
