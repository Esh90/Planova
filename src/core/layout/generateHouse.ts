import type { Brief, House, Plot } from "@/core/contracts";
import { generatePlan } from "./generatePlan";
import { layoutOptions, leftoverArea } from "./layoutOptions";
import { programFor } from "./program";

/**
 * More leftover space than this, in square metres, means the plot is roomy for the brief: rather than
 * stretching rooms to fill it, the plan becomes whichever layout suits the plot best.
 */
const LEFTOVER_LIMIT = 15;

/**
 * The floor plan for a plot and family, in plain code with no AI. A shape the family asked for is
 * kept as asked. Otherwise the plot decides: when the rooms asked for leave a lot of space over, the
 * best-fitting layout is chosen, such as one with a back garden, instead of oversized spare rooms.
 */
export function generateHouse(plot: Plot, brief: Brief): House {
  const plan = generatePlan(plot, brief);
  const program = programFor(brief);
  const askedForShape = program.shape !== "standard" || program.openPlan || program.side !== "none";
  if (askedForShape || leftoverArea(plan) <= LEFTOVER_LIMIT) return plan;
  const [best] = layoutOptions(plot, brief, { count: 1 });
  return best && leftoverArea(best.house) < leftoverArea(plan) ? best.house : plan;
}
