import type { Plot } from "@/core/contracts";
import { planToWorld, solarMoment, sunPosition } from "@/core/geometry";
import type { Tint } from "../materials/palette";

/** Which day to light: today, or the shortest and longest days, which matter most for light and shade. */
export type DayChoice = "today" | "winter" | "summer";
export interface DaylightSettings { day: DayChoice; hour: number; playing: boolean }

/** The span of the time slider and the day the world opens on, in solar hours. */
export const FIRST_HOUR = 5;
export const LAST_HOUR = 23;
export const DEFAULT_SETTINGS: DaylightSettings = { day: "today", hour: 10.5, playing: false };

/** Everything that changes between noon and midnight, worked out from where the sun is. */
export interface LightState {
  /** Unit vector towards the sun in three.js coordinates. */
  sunDirection: [number, number, number];
  altitudeDeg: number;
  /** 1 in full daylight, 0 at night, blending through dusk. */
  day: number;
  sunColour: Tint;
  sunIntensity: number;
  skyLight: number;
  fill: number;
  /** How strongly lamps, downlights and LED strips glow. They brighten as daylight fades. */
  glow: number;
  lampIntensity: number;
  stars: number;
}

/** Daylight fades in over these altitudes: from civil dusk to a sun clear of the rooftops. */
const DUSK_FROM = -6;
const DAY_FROM = 8;
const SUN = { full: 3.4, warmBelow: 25 };
/** Low sun is warm orange; high sun is a warm white. */
const LOW_SUN: Tint = [1, 0.55, 0.3];
const HIGH_SUN: Tint = [1, 0.94, 0.84];
const NIGHT = { sky: 0.06, fill: 0.08 };
const DAY = { sky: 0.6, fill: 0.45 };
const GLOW = { day: 0.4, night: 2.2 };
const LAMP = { day: 0.35, night: 2.4 };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function dateFor(choice: DayChoice, today: Date): [number, number, number] {
  if (choice === "winter") return [today.getFullYear(), 11, 21];
  if (choice === "summer") return [today.getFullYear(), 5, 21];
  return [today.getFullYear(), today.getMonth(), today.getDate()];
}

/** The light for a plot at a chosen day and solar hour. */
export function lightFor(plot: Plot, settings: DaylightSettings, today: Date): LightState {
  const [year, month, date] = dateFor(settings.day, today);
  const sun = sunPosition(plot, solarMoment(plot, year, month, date, settings.hour));
  const day = clamp01((sun.altitudeDeg - DUSK_FROM) / (DAY_FROM - DUSK_FROM));
  const warmth = clamp01(sun.altitudeDeg / SUN.warmBelow);
  const sunColour: Tint = [mix(LOW_SUN[0], HIGH_SUN[0], warmth), mix(LOW_SUN[1], HIGH_SUN[1], warmth), mix(LOW_SUN[2], HIGH_SUN[2], warmth)];
  const night = 1 - day;
  return {
    sunDirection: planToWorld(sun.direction),
    altitudeDeg: sun.altitudeDeg,
    day,
    sunColour,
    sunIntensity: sun.altitudeDeg > 0 ? SUN.full * clamp01(sun.altitudeDeg / 12) : 0,
    skyLight: mix(NIGHT.sky, DAY.sky, day),
    fill: mix(NIGHT.fill, DAY.fill, day),
    glow: mix(GLOW.day, GLOW.night, night),
    lampIntensity: mix(LAMP.day, LAMP.night, night),
    stars: clamp01((-sun.altitudeDeg - 4) / 8),
  };
}

/** "10:30 am" style text for a solar hour. */
export function hourLabel(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60) % 60;
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
