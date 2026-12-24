import { getPosition } from "suncalc";
import type { Plot, Vec3 } from "@/core/contracts";

/** The sun as seen from the plot: how high and which way, and a unit vector towards it in plan coordinates. */
export interface SunPosition { altitudeDeg: number; azimuthDeg: number; direction: Vec3 }

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * The moment for a calendar day and an hour of local solar time at the plot. Solar time ignores
 * time zones and daylight saving: 12:00 is always when the sun is highest, which is what matters
 * for light and shade. The app says "solar time" wherever it shows these hours.
 */
export function solarMoment(plot: Plot, year: number, monthIndex: number, day: number, solarHour: number): Date {
  const utcHours = solarHour - plot.center.lng / 15;
  return new Date(Date.UTC(year, monthIndex, day) + utcHours * 3600 * 1000);
}

/** Where the sun is over the plot at a moment, turned into the plan's own directions using its bearing. */
export function sunPosition(plot: Plot, moment: Date): SunPosition {
  const { altitude, azimuth } = getPosition(moment, plot.center.lat, plot.center.lng);
  const [alt, bearing, b] = [toRadians(altitude), toRadians(azimuth), toRadians(plot.bearingDeg)];
  const [east, north, up] = [Math.sin(bearing) * Math.cos(alt), Math.cos(bearing) * Math.cos(alt), Math.sin(alt)];
  // planToEastNorth rotates plan axes onto east and north; this is its inverse.
  const x = east * Math.cos(b) - north * Math.sin(b);
  const y = east * Math.sin(b) + north * Math.cos(b);
  return { altitudeDeg: altitude, azimuthDeg: azimuth, direction: [x, y, up] };
}
