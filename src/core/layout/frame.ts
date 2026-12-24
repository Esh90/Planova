import type { Plot } from "@/core/contracts";
import { FRONT_BAND_DEPTH, GUEST_LOUNGE_MIN_PLOT, HALL_WIDTH, MIN_ROOM, PORCH_DEPTH, PORCH_DEPTH_WITH_CAR, WIDE_PLOT, YARD_DEPTH } from "./constants";
import type { Program } from "./program";

export type Arrangement = "narrow" | "wide";

/**
 * The plan's skeleton: a porch at the front, a band with the lounge, then a hall running to the
 * back with a column of rooms on each side, and a strip of yard behind.
 */
export interface Frame {
  arrangement: Arrangement;
  width: number;
  depth: number;
  porch: number;
  frontEnd: number;
  backEnd: number;
  leftWidth: number;
  hallX: number;
  hallWidth: number;
  rightX: number;
  rightWidth: number;
  guestLounge: boolean;
  /** Open green space cut out of one column of rooms, from front to back along the plot. */
  garden: { column: "left" | "right"; from: number; to: number; kind: "garden" | "courtyard" } | null;
}

/** Plots at least this deep keep a strip of yard at the back for light and air. */
const YARD_MIN_PLOT_DEPTH = 12;
/** Depth always left for the rooms behind the lounge: a washroom and a small bedroom. */
const MIN_STACK_DEPTH = 5;
const STEP = 0.05;
const snap = (value: number) => Math.round(value / STEP) * STEP;

/** Garden and courtyard sizes in metres, our own design choices. */
const GARDEN = { share: 0.4, min: 2.4, max: 5, roomBehind: 2.8, roomInFront: 1.9 };
const COURT = { share: 0.3, min: 2.4, max: 3.6, frontShare: 0.4 };

/** Where the open space goes, or null if the plan is a plain rectangle or the plot is too small for it. */
function gardenFor(program: Program, column: "left" | "right", frontEnd: number, backEnd: number): Frame["garden"] {
  const available = backEnd - frontEnd;
  if (program.shape === "l-shaped") {
    // A garden at the back only needs a small room in front of it, so it fits even small plots.
    const depth = snap(Math.min(GARDEN.max, Math.max(GARDEN.min, available * GARDEN.share), available - GARDEN.roomInFront));
    return depth >= GARDEN.min ? { column, from: backEnd - depth, to: backEnd, kind: "garden" } : null;
  }
  if (program.shape === "courtyard") {
    const depth = snap(Math.min(COURT.max, Math.max(COURT.min, available * COURT.share)));
    const from = snap(frontEnd + Math.max(GARDEN.roomInFront, (available - depth) * COURT.frontShare));
    const fits = depth >= COURT.min && backEnd - (from + depth) >= GARDEN.roomBehind;
    return fits ? { column, from, to: from + depth, kind: "courtyard" } : null;
  }
  return null;
}

export function frameFor(plot: Plot, program: Program): Frame {
  const { width, depth } = plot;
  const yard = depth >= YARD_MIN_PLOT_DEPTH ? YARD_DEPTH : 0;
  const roomForPorch = depth - yard - FRONT_BAND_DEPTH - MIN_STACK_DEPTH;
  const porch = snap(Math.max(PORCH_DEPTH, Math.min(program.hasCar ? PORCH_DEPTH_WITH_CAR : PORCH_DEPTH, roomForPorch)));
  const side = snap((width - HALL_WIDTH) / 2);
  const twoColumns = side >= MIN_ROOM.bedroom.side;
  const leftWidth = twoColumns ? side : 0;
  const frontEnd = porch + FRONT_BAND_DEPTH;
  const backEnd = depth - yard;
  return {
    arrangement: width >= WIDE_PLOT ? "wide" : "narrow",
    width, depth, porch,
    frontEnd,
    backEnd,
    leftWidth,
    hallX: leftWidth,
    hallWidth: HALL_WIDTH,
    rightX: leftWidth + HALL_WIDTH,
    rightWidth: width - leftWidth - HALL_WIDTH,
    guestLounge: twoColumns && (program.guestLounge ?? width >= GUEST_LOUNGE_MIN_PLOT),
    garden: gardenFor(program, twoColumns ? "left" : "right", frontEnd, backEnd),
  };
}
