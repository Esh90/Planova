import type { Brief, House, Plot } from "@/core/contracts";
import { sampleHouse } from "@/core/fixtures";

/** Placeholder until the template generator (E8) replaces it. */
export function generateHouse(plot: Plot, brief: Brief): House {
  return { ...sampleHouse, plot, finishes: { ...sampleHouse.finishes, style: brief.style ?? sampleHouse.finishes.style } };
}
