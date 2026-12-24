import { FURNITURE, type FurnitureKind, TV_CABINET_HEIGHT } from "@/core/layout/furniture";
import type { Surface } from "../materials/surfaces";

/**
 * One box of a piece of furniture in the piece's own frame: x across its width from the centre,
 * y up from the floor, z from back (negative) to front (positive).
 */
export interface Part { surface: Surface; min: [number, number, number]; max: [number, number, number] }

const box = (surface: Surface, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Part =>
  ({ surface, min: [x0, y0, z0], max: [x1, y1, z1] });

/** A full-size block, for cabinets and other plain pieces. */
const block = (surface: Surface, w: number, h: number, d: number) => [box(surface, -w / 2, 0, -d / 2, w / 2, h, d / 2)];

/** A table lamp with a glowing shade, standing on whatever is below it. */
export function tableLamp(surfaceHeight: number): Part[] {
  return [
    box("metal", -0.06, surfaceHeight, -0.06, 0.06, surfaceHeight + 0.03, 0.06),
    box("metal", -0.015, surfaceHeight + 0.03, -0.015, 0.015, surfaceHeight + 0.3, 0.015),
    box("glow", -0.13, surfaceHeight + 0.26, -0.13, 0.13, surfaceHeight + 0.48, 0.13),
  ];
}

/** A wall-hung-style TV on a short stand, sitting on whatever unit is below it. */
export function tvScreen(unitHeight: number): Part[] {
  return [
    box("metal", -0.12, unitHeight - 0.02, -0.12, 0.12, unitHeight + 0.1, 0),
    box("frame", -0.62, unitHeight + 0.1, -0.08, 0.62, unitHeight + 0.82, -0.04),
  ];
}

function bed(w: number, d: number): Part[] {
  const pillow = (side: number) => box("linen", side * w * 0.05, 0.52, -d / 2 + 0.12, side * w * 0.45, 0.64, -d / 2 + 0.5);
  return [
    box("accent", -w / 2, 0.05, -d / 2, w / 2, 0.3, d / 2),
    box("linen", -w / 2 + 0.03, 0.3, -d / 2 + 0.08, w / 2 - 0.03, 0.52, d / 2 - 0.02),
    box("accent", -w / 2, 0, -d / 2, w / 2, 1.0, -d / 2 + 0.08),
    pillow(-1), pillow(1),
  ];
}

function seat(w: number, d: number): Part[] {
  const arm = 0.16;
  return [
    box("fabric", -w / 2, 0.05, -d / 2, w / 2, 0.42, d / 2),
    box("fabric", -w / 2, 0.42, -d / 2, w / 2, 0.85, -d / 2 + 0.2),
    box("fabric", -w / 2, 0.05, -d / 2, -w / 2 + arm, 0.62, d / 2),
    box("fabric", w / 2 - arm, 0.05, -d / 2, w / 2, 0.62, d / 2),
  ];
}

/** The boxes that make up each kind of furniture. `width` is the placed width for stretchable pieces. */
export function partsOf(kind: FurnitureKind, width?: number): Part[] {
  const { w: catalogWidth, d, h } = FURNITURE[kind];
  const w = width ?? catalogWidth;
  switch (kind) {
    case "doubleBed":
    case "singleBed":
      return bed(w, d);
    case "sofa":
    case "loveseat":
    case "armchair":
      return seat(w, d);
    case "desk":
    case "coffeeTable":
    case "diningTable":
      return [
        box("accent", -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2),
        box("accent", -w / 2 + 0.04, 0, -d / 2 + 0.04, w / 2 - 0.04, h - 0.04, -d / 2 + 0.08),
        box("accent", -w / 2 + 0.04, 0, d / 2 - 0.08, w / 2 - 0.04, h - 0.04, d / 2 - 0.04),
      ];
    case "tvUnit":
      return [...block("accent", w, TV_CABINET_HEIGHT, d), ...tvScreen(TV_CABINET_HEIGHT)];
    case "counter":
      return [box("ceramic", -w / 2, 0, -d / 2, w / 2, h - 0.04, d / 2 - 0.02), box("marble", -w / 2, h - 0.04, -d / 2, w / 2, h, d / 2)];
    case "fridge":
      return block("appliance", w, h, d);
    case "wc":
      return [box("ceramic", -0.18, 0, -d / 2 + 0.12, 0.18, 0.4, d / 2), box("ceramic", -w / 2, 0, -d / 2, w / 2, h, -d / 2 + 0.16)];
    case "basin":
      return [box("ceramic", -w / 2, 0, -d / 2, w / 2, h, d / 2)];
    case "shower":
    case "prayerRug":
    case "rug":
      return block(kind === "shower" ? "ceramic" : "rug", w, Math.max(h, 0.012), d);
    case "bigPlant":
      return [box("terrazzo", -0.25, 0, -0.25, 0.25, 0.45, 0.25), box("plant", -w / 2, 0.45, -d / 2, w / 2, h, d / 2)];
    case "plant":
      return [box("terrazzo", -0.16, 0, -0.16, 0.16, 0.38, 0.16), box("plant", -w / 2, 0.38, -d / 2, w / 2, h, d / 2)];
    case "outdoorSet":
      return [
        box("metal", -0.35, 0.7, -0.35, 0.35, 0.74, 0.35),
        box("metal", -0.04, 0, -0.04, 0.04, 0.7, 0.04),
        ...[-1, 1].flatMap((side) => [
          box("metal", side * 0.6 - 0.25, 0.42, -0.25, side * 0.6 + 0.25, 0.46, 0.25),
          box("metal", side * 0.6 - 0.25, 0.46, -0.27, side * 0.6 + 0.25, h, -0.23),
        ]),
      ];
    case "sideTable":
      return [...block("accent", w, h, d), ...tableLamp(h)];
    case "wardrobe":
    case "smallWardrobe":
    case "shelf":
      return block("accent", w, h, d);
  }
}
