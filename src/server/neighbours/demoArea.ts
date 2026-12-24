import { DEMO_PLOT } from "@/features/map/demoPlot";
import saved from "./demoArea.json" with { type: "json" };
import type { MappedBuilding } from "./types";

/** Degrees: about 65 m, so everything around the plot is still inside the saved area. */
const COVERED = 0.0006;

/** Saved OpenStreetMap buildings around the demo plot, or null elsewhere. */
export function demoBuildings({ lat, lng }: { lat: number; lng: number }): MappedBuilding[] | null {
  const { center } = DEMO_PLOT;
  const inside = Math.abs(lat - center.lat) < COVERED && Math.abs(lng - center.lng) < COVERED;
  return inside ? (saved as MappedBuilding[]) : null;
}
