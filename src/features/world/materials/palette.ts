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
}

export const SURFACE_LOOKS: Record<Surface, SurfaceLook> = {
  wallInterior: { tint: [0.93, 0.9, 0.85], roughness: 0.92 },
  wallExterior: { tint: [0.9, 0.85, 0.76], roughness: 0.95 },
  boundary: { tint: [0.8, 0.75, 0.66], roughness: 0.95 },
  ceiling: { tint: [0.96, 0.95, 0.93], roughness: 0.95 },
  roof: { tint: [0.66, 0.64, 0.6], roughness: 0.95 },
  marble: { tint: [0.93, 0.91, 0.87], roughness: 0.18 },
  wood: { tint: [0.56, 0.39, 0.25], roughness: 0.55 },
  tile: { tint: [0.86, 0.86, 0.84], roughness: 0.3 },
  terrazzo: { tint: [0.82, 0.79, 0.74], roughness: 0.35 },
  concrete: { tint: [0.62, 0.61, 0.59], roughness: 0.9 },
  pavers: { tint: [0.68, 0.61, 0.52], roughness: 0.9 },
  terraceTile: { tint: [0.74, 0.6, 0.49], roughness: 0.8 },
  accent: { tint: [0.37, 0.25, 0.16], roughness: 0.5 },
  frame: { tint: [0.17, 0.17, 0.18], roughness: 0.45, metalness: 0.6 },
  metal: { tint: [0.24, 0.24, 0.25], roughness: 0.4, metalness: 0.8 },
  glass: { tint: [0.72, 0.82, 0.86], roughness: 0.05, opacity: 0.2 },
  frostedGlass: { tint: [0.9, 0.92, 0.93], roughness: 0.6, opacity: 0.82 },
  slats: { tint: [0.37, 0.25, 0.16], roughness: 0.6 },
  ground: { tint: [0.45, 0.47, 0.34], roughness: 1 },
  street: { tint: [0.23, 0.23, 0.24], roughness: 0.95 },
  kerb: { tint: [0.64, 0.63, 0.6], roughness: 0.9 },
  neighbour: { tint: [0.85, 0.81, 0.74], roughness: 0.95 },
  neighbourRoof: { tint: [0.62, 0.6, 0.57], roughness: 0.95 },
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
