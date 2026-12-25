import type { CarModel } from "@/core/contracts";

/** Our own design choices, not building regulations. The app says so wherever it shows a result. */

/** Approximate sizes in metres. */
export const CAR_SIZES: Record<Exclude<CarModel, "none">, { length: number; width: number }> = {
  hatchback: { length: 4.0, width: 1.75 },
  sedan: { length: 4.7, width: 1.85 },
  suv: { length: 4.9, width: 1.95 },
  pickup: { length: 5.4, width: 2.0 },
};
/** Space on the driver's side, so the door can open. */
export const DRIVER_SIDE_GAP = 0.6;
/** Space on every other side. */
export const CAR_GAP = 0.3;

/** A bedroom fails when more than this share of it can be seen from one neighbour window. */
export const VISIBLE_SHARE_LIMIT = 0.2;
/** Neighbour windows are estimated at this height above each floor. */
export const NEIGHBOUR_EYE_HEIGHT = 1.5;
/** Height above the floor of the points we look for inside a bedroom: a person sitting on a bed. */
export const TARGET_HEIGHT = 1.2;
/** Walls closer than this to the plot are assumed to have no windows. */
export const BLANK_WALL_DISTANCE = 1.5;
/** Assumed wall around the plot: about 7 ft. */
export const BOUNDARY_WALL_HEIGHT = 2.1;
/** Beyond this distance we don't count a view into a room. */
export const MAX_VIEW_DISTANCE = 30;
/** A slatted or frosted screen only lets a view through almost straight on and very close. */
export const SCREEN_OPEN_ANGLE_DEG = 10;
export const SCREEN_OPEN_DISTANCE = 3;

/** Paths are drawn just above the floor. */
export const PATH_HEIGHT = 0.05;
