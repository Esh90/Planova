import type { Plot } from "@/core/contracts";
import { PLOT_PRESETS } from "./plotSizes";

const [SIZE] = PLOT_PRESETS;

/**
 * A real street whose buildings are saved with the app, so the demo works when map services are down.
 * The plot stands on the open land beside the houses there, facing Street 40.
 */
export const DEMO_PLOT: Plot = {
  center: { lat: 33.705565, lng: 73.039059 }, width: SIZE.width, depth: SIZE.depth, bearingDeg: 57, address: "Demo area, Islamabad",
};

/**
 * Where "Show me a demo plot" goes: a street of houses in G-11/4 with vacant plots in the Islamabad
 * data, so the demo shows real open plots between real neighbours.
 */
export const DEMO_START = { center: [73.002453, 33.667955] as [number, number], address: "Street 132, G-11/4, Islamabad" };
