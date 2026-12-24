import type { Plot } from "@/core/contracts";
import { PLOT_PRESETS } from "./plotSizes";

const [SIZE] = PLOT_PRESETS;

/** A real street whose buildings are saved with the app, so the demo works when map services are down. */
export const DEMO_PLOT: Plot = {
  center: { lat: 33.705682, lng: 73.039194 }, width: SIZE.width, depth: SIZE.depth, bearingDeg: 58, address: "Demo area, Islamabad",
};
