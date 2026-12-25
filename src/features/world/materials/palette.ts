import type { Pattern } from "./proceduralTextures";
import type { Surface } from "./surfaces";

/**
 * Physical surface tints as sRGB values from 0 to 1. These describe real materials (plaster, marble,
 * walnut), not brand colours, so they live here and not in ui/tokens.css.
 */
export type Tint = readonly [number, number, number];

export interface SurfaceLook {
  tint: Tint;
  roughness: number;
  metalness?: number;
  opacity?: number;
  /** Surface detail, coloured by the tint. */
  pattern?: Pattern;
  /** Strength of the relief drawn from the pattern. */
  bump?: number;
  /** Makes the surface give off its own light, at this strength: lamps, LED strips. */
  glow?: number;
  /**
   * How much sky light the surface takes. Sky light ignores walls, so indoor finishes take less and
   * the warm lamps give the rooms their light instead.
   */
  sky?: number;
}

export const SURFACE_LOOKS: Record<Surface, SurfaceLook> = {
  wallInterior: { tint: [0.93, 0.9, 0.85], roughness: 0.92, pattern: "plaster", bump: 0.4, sky: 0.4 },
  wallExterior: { tint: [0.9, 0.85, 0.76], roughness: 0.95, pattern: "plaster", bump: 1 },
  boundary: { tint: [0.8, 0.75, 0.66], roughness: 0.95, pattern: "concrete", bump: 1 },
  ceiling: { tint: [0.96, 0.95, 0.93], roughness: 0.95, pattern: "plaster", bump: 0.2, sky: 0.3 },
  roof: { tint: [0.72, 0.67, 0.6], roughness: 1, pattern: "concrete", bump: 1 },
  marble: { tint: [0.93, 0.91, 0.87], roughness: 0.18, pattern: "marble", sky: 0.55 },
  wood: { tint: [0.56, 0.39, 0.25], roughness: 0.55, pattern: "wood", bump: 0.6, sky: 0.45 },
  tile: { tint: [0.86, 0.86, 0.84], roughness: 0.3, pattern: "tile", bump: 1, sky: 0.5 },
  terrazzo: { tint: [0.82, 0.79, 0.74], roughness: 0.35, pattern: "terrazzo", bump: 0.3, sky: 0.5 },
  concrete: { tint: [0.62, 0.61, 0.59], roughness: 0.9, pattern: "concrete", bump: 1 },
  pavers: { tint: [0.68, 0.61, 0.52], roughness: 0.9, pattern: "pavers", bump: 2 },
  terraceTile: { tint: [0.74, 0.6, 0.49], roughness: 0.8, pattern: "terraceTile", bump: 1.5 },
  accent: { tint: [0.37, 0.25, 0.16], roughness: 0.5, sky: 0.6 },
  frame: { tint: [0.17, 0.17, 0.18], roughness: 0.45, metalness: 0.6 },
  metal: { tint: [0.24, 0.24, 0.25], roughness: 0.4, metalness: 0.8 },
  glass: { tint: [0.72, 0.82, 0.86], roughness: 0.05, opacity: 0.2 },
  frostedGlass: { tint: [0.9, 0.92, 0.93], roughness: 0.6, opacity: 0.82 },
  slats: { tint: [0.37, 0.25, 0.16], roughness: 0.6 },
  ground: { tint: [0.45, 0.47, 0.34], roughness: 1, pattern: "grass", bump: 2 },
  street: { tint: [0.23, 0.23, 0.24], roughness: 0.95, pattern: "asphalt", bump: 1.5 },
  kerb: { tint: [0.64, 0.63, 0.6], roughness: 0.9, pattern: "concrete", bump: 1 },
  neighbour: { tint: [0.88, 0.84, 0.77], roughness: 0.95, pattern: "facade", bump: 0.5 },
  fabric: { tint: [0.55, 0.5, 0.44], roughness: 0.95, sky: 0.5 },
  linen: { tint: [0.92, 0.9, 0.86], roughness: 0.9, sky: 0.5 },
  ceramic: { tint: [0.95, 0.95, 0.94], roughness: 0.15, sky: 0.6 },
  appliance: { tint: [0.76, 0.77, 0.78], roughness: 0.35, metalness: 0.7, sky: 0.6 },
  plant: { tint: [0.27, 0.42, 0.22], roughness: 0.8 },
  teak: { tint: [0.62, 0.4, 0.24], roughness: 0.55, pattern: "wood", bump: 0.4, sky: 0.7 },
  stone: { tint: [0.86, 0.78, 0.64], roughness: 0.9, pattern: "concrete", bump: 1.5 },
  trim: { tint: [0.96, 0.93, 0.86], roughness: 0.8, pattern: "plaster", bump: 0.3 },
  glow: { tint: [1, 0.86, 0.66], roughness: 1, glow: 2.4 },
  cove: { tint: [1, 0.84, 0.6], roughness: 1, glow: 4 },
  art: { tint: [1, 1, 1], roughness: 0.6, sky: 0.5 },
  bark: { tint: [0.55, 0.47, 0.4], roughness: 1, pattern: "wood", bump: 1 },
  leaves: { tint: [0.7, 0.85, 0.55], roughness: 0.8 },
  clayTile: { tint: [0.72, 0.36, 0.22], roughness: 0.8, pattern: "terraceTile", bump: 1.5 },
  planting: { tint: [0.34, 0.4, 0.24], roughness: 1, pattern: "grass", bump: 2.5 },
  rug: { tint: [0.62, 0.47, 0.36], roughness: 1, sky: 0.5 },
  neighbourRoof: { tint: [0.62, 0.6, 0.57], roughness: 0.95, pattern: "concrete", bump: 1 },
};

/** Outside plaster colour for each house style: crisp white, warm cream, or sandy classic. */
export const EXTERIOR_BY_STYLE: Record<string, Tint> = {
  modern: [0.97, 0.96, 0.94],
  "warm-minimal": [0.95, 0.9, 0.82],
  classic: [0.93, 0.84, 0.66],
  mediterranean: [0.97, 0.93, 0.85],
  industrial: [1, 1, 1],
  "contemporary-dark": [0.24, 0.24, 0.26],
};

/** Named wall paints and accents the user can choose by voice or text. Unknown names keep the default. */
export const WALL_PAINTS: Record<string, Tint> = {
  "warm-white": [0.93, 0.9, 0.85], white: [0.95, 0.95, 0.94], cream: [0.94, 0.9, 0.8],
  sand: [0.89, 0.82, 0.7], beige: [0.88, 0.82, 0.72], grey: [0.78, 0.78, 0.77], gray: [0.78, 0.78, 0.77],
  sage: [0.74, 0.78, 0.7], green: [0.66, 0.74, 0.62], blue: [0.7, 0.77, 0.84], terracotta: [0.8, 0.55, 0.42],
  pink: [0.9, 0.78, 0.76], yellow: [0.93, 0.87, 0.66],
};

export const ACCENTS: Record<string, SurfaceLook> = {
  walnut: { tint: [0.37, 0.25, 0.16], roughness: 0.5 },
  teak: { tint: [0.5, 0.33, 0.18], roughness: 0.5 },
  oak: { tint: [0.68, 0.52, 0.34], roughness: 0.55 },
  white: { tint: [0.9, 0.9, 0.88], roughness: 0.4 },
  black: { tint: [0.09, 0.09, 0.1], roughness: 0.4 },
  brass: { tint: [0.72, 0.57, 0.3], roughness: 0.3, metalness: 1 },
};

/** Finds a named finish, allowing phrases such as "light grey walls". */
export function findNamed<T>(table: Record<string, T>, name: string): T | undefined {
  const lower = name.toLowerCase();
  const key = Object.keys(table).sort((a, b) => b.length - a.length).find((k) => lower.includes(k));
  return key ? table[key] : undefined;
}

/** Warm white of an indoor bulb, about 3000 K. */
export const LAMP_TINT: Tint = [1, 0.82, 0.62];

/** Blue sky fill from above, warm bounce from the ground, and cool moonlight after dark. */
export const MOON_TINT: Tint = [0.62, 0.72, 1];
export const SKY_FILL: Tint = [0.72, 0.82, 1];
export const GROUND_FILL: Tint = [0.62, 0.55, 0.45];

/**
 * Hours of sun, from none to all day: deep navy through amber to pale gold, darkest to brightest so
 * it reads without colour too.
 */
export const SUN_RAMP: readonly Tint[] = [[0.1, 0.15, 0.3], [0.38, 0.25, 0.45], [0.82, 0.42, 0.2], [1, 0.76, 0.3], [1, 0.95, 0.72]];

/** The ramp colour for a share from 0 to 1. */
export function rampTint(ramp: readonly Tint[], share: number): Tint {
  const t = Math.min(1, Math.max(0, share)) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(t));
  const f = t - i;
  const [a, b] = [ramp[i], ramp[i + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/**
 * House colours common on Pakistani streets, as multipliers on the neighbour facade: off-white, warm
 * beige, sand, pale grey and a muted terracotta. Each neighbour takes one, so the street varies.
 */
export const STREET_TINTS: readonly Tint[] = [[1, 1, 1], [1.02, 0.95, 0.84], [0.98, 0.9, 0.74], [0.86, 0.87, 0.88], [0.95, 0.78, 0.66]];
