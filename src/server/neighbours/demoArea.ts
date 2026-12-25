import { DEMO_PLOT } from "@/features/map/demoPlot";
import saved from "./demoArea.json" with { type: "json" };
import type { MappedBuilding } from "./types";

/** Degrees: about 65 m, so everything around the plot is still inside the saved area. */
const COVERED = 0.0006;
/** How far around the demo plot the saved buildings reach, in metres. */
export const DEMO_REACH = 60;

export const isDemoArea = ({ lat, lng }: { lat: number; lng: number }): boolean =>
  Math.abs(lat - DEMO_PLOT.center.lat) < COVERED && Math.abs(lng - DEMO_PLOT.center.lng) < COVERED;

/** Saved OpenStreetMap buildings around the demo plot, or null elsewhere. */
export const demoBuildings = (center: { lat: number; lng: number }): MappedBuilding[] | null => (isDemoArea(center) ? (saved as MappedBuilding[]) : null);
