import type { House, Plot, TestContext, TestResult, VerifiedFix } from "@/core/contracts";
import { runTests } from "@/core/family-tests";
import { sampleBrief, sampleHouse } from "@/core/fixtures";
import { findFixes } from "@/core/fixes";
import { applyPatch } from "@/core/layout/applyPatch";
import { DEMO_PLOT } from "@/features/map/demoPlot";
import { demoBuildings } from "@/server/neighbours/demoArea";
import { toNeighbours } from "@/server/neighbours/toNeighbours";

/** The sample house, standing on a real street between its real neighbours. */
const PLOT: Plot = { ...DEMO_PLOT, width: sampleHouse.plot.width, depth: sampleHouse.plot.depth };
export const HOUSE: House = { ...sampleHouse, plot: PLOT };
const CONTEXT: TestContext = {
  neighbours: toNeighbours(demoBuildings(PLOT.center) ?? [], PLOT), brief: sampleBrief, date: new Date("2026-12-21T12:00:00Z"),
};
const RESULTS = runTests(HOUSE, CONTEXT);

export interface Finding { test: TestResult; fix: VerifiedFix | null; fixedHouse: House | null }

/** What the real test found here, with its first proven fix. */
export function findingFor(id: "guestPrivacy" | "neighbourView" | "carFit"): Finding {
  const test = RESULTS.find(({ testId }) => testId === id);
  if (!test) throw new Error(`No ${id} result for the sample house`);
  const [fix] = test.status === "fail" ? findFixes(HOUSE, test, CONTEXT) : [];
  const changed = fix && applyPatch(HOUSE, fix.patch);
  return changed?.ok ? { test, fix, fixedHouse: changed.value } : { test, fix: null, fixedHouse: null };
}
