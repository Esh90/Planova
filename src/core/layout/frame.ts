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
}

/** Plots at least this deep keep a strip of yard at the back for light and air. */
const YARD_MIN_PLOT_DEPTH = 12;
/** Depth always left for the rooms behind the lounge: a washroom and a small bedroom. */
const MIN_STACK_DEPTH = 5;
const STEP = 0.05;
const snap = (value: number) => Math.round(value / STEP) * STEP;

export function frameFor(plot: Plot, program: Program): Frame {
  const { width, depth } = plot;
  const yard = depth >= YARD_MIN_PLOT_DEPTH ? YARD_DEPTH : 0;
  const roomForPorch = depth - yard - FRONT_BAND_DEPTH - MIN_STACK_DEPTH;
  const porch = snap(Math.max(PORCH_DEPTH, Math.min(program.hasCar ? PORCH_DEPTH_WITH_CAR : PORCH_DEPTH, roomForPorch)));
  const side = snap((width - HALL_WIDTH) / 2);
  const twoColumns = side >= MIN_ROOM.bedroom.side;
  const leftWidth = twoColumns ? side : 0;
  return {
    arrangement: width >= WIDE_PLOT ? "wide" : "narrow",
    width, depth, porch,
    frontEnd: porch + FRONT_BAND_DEPTH,
    backEnd: depth - yard,
    leftWidth,
    hallX: leftWidth,
    hallWidth: HALL_WIDTH,
    rightX: leftWidth + HALL_WIDTH,
    rightWidth: width - leftWidth - HALL_WIDTH,
    guestLounge: twoColumns && (program.guestLounge ?? width >= GUEST_LOUNGE_MIN_PLOT),
  };
}
