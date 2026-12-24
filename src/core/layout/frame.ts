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
  /** Width of a lawn beside the driveway at the front, or 0 for paving across the whole width. */
  frontLawn: number;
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
/** A lawn across the back: a share of the depth behind the lounge, keeping enough for the rooms. */
const REAR = { share: 0.35, min: 3, max: 6, roomsKept: 5 };
/** A front lawn takes up to this share of the width, always leaving a driveway this wide. */
const FRONT_LAWN = { share: 0.42, driveway: 3.4, min: 1.8 };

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
  // A rear garden simply ends the house earlier; the open ground behind it becomes the garden.
  const rear = program.shape === "rear-garden"
    ? snap(Math.min(REAR.max, Math.max(REAR.min, (depth - yard - frontEnd) * REAR.share), depth - yard - frontEnd - REAR.roomsKept))
    : 0;
  const backEnd = depth - yard - (rear >= REAR.min ? rear : 0);
  const lawn = snap(Math.min(width * FRONT_LAWN.share, width - FRONT_LAWN.driveway));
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
    frontLawn: program.frontLawn && lawn >= FRONT_LAWN.min ? lawn : 0,
  };
}
