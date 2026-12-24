import { feetToMetres } from "@/ui/units";

export interface PlotSize { width: number; depth: number }

export const PLOT_PRESETS = [
  { id: "small", label: "25 × 45 ft", width: feetToMetres(25), depth: feetToMetres(45) },
  { id: "medium", label: "35 × 65 ft", width: feetToMetres(35), depth: feetToMetres(65) },
  { id: "large", label: "50 × 90 ft", width: feetToMetres(50), depth: feetToMetres(90) },
] as const;

/** Limits for a custom size, in feet. Our own design limits, not a building rule. */
export const CUSTOM_SIZE_FEET = { min: 18, max: 120 } as const;

export const clampFeet = (feet: number): number =>
  Math.min(CUSTOM_SIZE_FEET.max, Math.max(CUSTOM_SIZE_FEET.min, feet));
