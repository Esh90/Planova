import type { House, TestContext, TestId, TestResult, VerifiedFix } from "@/core/contracts";
import { runTests } from "@/core/family-tests";
import { applyPatch } from "@/core/layout/applyPatch";
import { carFitFixes } from "./carFitFixes";
import { guestPrivacyFixes } from "./guestPrivacyFixes";
import { neighbourViewFixes } from "./neighbourViewFixes";
import type { Candidate, FixFinder } from "./types";

const MAX_FIXES = 2;

/** To add fixes for a test: write one finder and add it here. */
const FINDERS: Partial<Record<TestId, FixFinder>> = {
  guestPrivacy: guestPrivacyFixes,
  neighbourView: neighbourViewFixes,
  carFit: carFitFixes,
};

const SEVERITY: Record<TestResult["status"], number> = { pass: 0, "not-applicable": 0, warn: 1, fail: 2 };

/** Applies the idea, runs every test again, and keeps it only if this test passes and no other gets worse. */
function verify(house: House, candidate: Candidate, before: TestResult[], failed: TestResult, context: TestContext): VerifiedFix[] {
  const changed = applyPatch(house, candidate.patch);
  if (!changed.ok) return [];
  const results = runTests(changed.value, context);
  const after = results.find(({ testId }) => testId === failed.testId);
  const nothingWorse = results.every((result) => {
    const earlier = before.find(({ testId }) => testId === result.testId);
    return SEVERITY[result.status] <= SEVERITY[earlier?.status ?? "pass"];
  });
  return after?.status === "pass" && nothingWorse ? [{ ...candidate, before: failed, after }] : [];
}

/** The best proven fixes, with the fewest changes first. Empty when no idea passes. */
export function findFixes(house: House, failed: TestResult, context: TestContext): VerifiedFix[] {
  const before = runTests(house, context);
  const candidates = FINDERS[failed.testId]?.(house, failed, context) ?? [];
  return candidates
    .flatMap((candidate) => verify(house, candidate, before, failed, context))
    .sort((a, b) => a.patch.ops.length - b.patch.ops.length)
    .slice(0, MAX_FIXES);
}
