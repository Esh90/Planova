/** 3D-only sizes in metres. Building sizes live in core/geometry/constants. */

/** Floor finishes sit just above their slab so the two never flicker. */
export const GROUND_FLOOR_LIFT = 0.02;
export const UPPER_FLOOR_LIFT = 0.01;

export const FRAME_SIZE = 0.06;
export const FRAME_DEPTH = 0.1;
export const GLASS_INSET = 0.04;
export const DOOR_LEAF_THICKNESS = 0.045;
/** Doors are drawn standing open, so people can walk through them. */
export const DOOR_OPEN_ANGLE = (80 * Math.PI) / 180;

export const SLAT_SPACING = 0.11;
export const SLAT_DEPTH = 0.12;
export const SLAT_THICKNESS = 0.02;
export const SLAT_TILT = (35 * Math.PI) / 180;
/** Privacy screens stand this far out from the wall face. */
export const SCREEN_OFFSET = 0.08;

export const RAILING_HEIGHT = 0.95;
export const RAILING_THICKNESS = 0.05;

export const GROUND_SIZE = 700;
/** Satellite ground stays inside the imagery even when the plot is turned. */
export const SATELLITE_GROUND_SIZE = 360;
export const GATE_PILLAR = 0.35;

export const CAMERA_FOV = 50;
export const EYE_HEIGHT = 1.6;
