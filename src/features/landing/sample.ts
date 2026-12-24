import type { House, TestContext, TestId, TestResult } from "@/core/contracts";
import { runTests } from "@/core/family-tests";
import { sampleBrief, sampleHouse, sampleNeighbours } from "@/core/fixtures";
import { findFixes } from "@/core/fixes";
import { applyPatch } from "@/core/layout/applyPatch";

const CONTEXT: TestContext = { neighbours: sampleNeighbours, brief: sampleBrief, date: new Date("2026-12-21T12:00:00Z") };
const RESULTS = runTests(sampleHouse, CONTEXT);

export function sampleResult(id: TestId): TestResult {
  const result = RESULTS.find(({ testId }) => testId === id);
  if (!result) throw new Error(`The sample house has no ${id} result`);
  return result;
}

/** The sample house after its first proven guest fix, with the new result. */
export function fixedSample(): { house: House; test: TestResult } {
  const [fix] = findFixes(sampleHouse, sampleResult("guestPrivacy"), CONTEXT);
  const changed = fix && applyPatch(sampleHouse, fix.patch);
  if (!changed?.ok) throw new Error("The sample house has no proven guest fix");
  return { house: changed.value, test: fix.after };
}
