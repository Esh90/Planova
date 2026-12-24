import type { RoomType } from "@/core/contracts";

/** Building dimensions in metres. These are our own design choices, not building rules. */
export const WALL_THICKNESS = 0.18;
export const SLAB_THICKNESS = 0.15;
export const BOUNDARY_WALL_HEIGHT = 1.5;
export const PARAPET_HEIGHT = 0.9;
export const GATE_WIDTH = 3.0;
/** Side margin kept between the gate and the porch corners. */
export const GATE_MARGIN = 0.3;

/** Rooms that are open to the sky: they get boundary walls or parapets instead of full walls. */
export const OUTDOOR_ROOM_TYPES: ReadonlySet<RoomType> = new Set(["porch", "yard", "terrace"]);

/** Two coordinates closer than this are treated as the same wall line. */
export const GEOMETRY_TOLERANCE = 0.01;

/** The id used for "no room" on either side of a wall. */
export const OUTSIDE = "outside";
/** The id used for the open roof above a lower room. */
export const ROOF = "roof";
