"use client";

import { useEffect, useMemo, useState } from "react";
import type { House, TestId, TestResult, VerifiedFix } from "@/core/contracts";
import { runTests } from "@/core/family-tests";
import { findFixes } from "@/core/fixes";
import { useProject } from "@/store/project";

export interface CheckedTest { result: TestResult; fixes: VerifiedFix[] }
export interface AppliedFix { fix: VerifiedFix; house: House }

/** Runs every test on the current house, and keeps the test shown in 3D up to date after each change. */
export function useFamilyTests() {
  const { house, neighbours, brief, activeTest, showTest, patchHouse, undo } = useProject();
  const [applied, setApplied] = useState<AppliedFix | null>(null);

  const tests = useMemo((): CheckedTest[] => {
    if (!house) return [];
    const context = { neighbours, brief, date: new Date() };
    return runTests(house, context).map((result) => ({ result, fixes: result.status === "fail" ? findFixes(house, result, context) : [] }));
  }, [house, neighbours, brief]);

  const current = tests.find(({ result }) => result.testId === activeTest?.testId)?.result ?? null;
  useEffect(() => { if (activeTest && current && activeTest !== current) showTest(current); }, [activeTest, current, showTest]);

  function apply(fix: VerifiedFix): boolean {
    const outcome = patchHouse(fix.patch);
    const { house: changed } = useProject.getState();
    if (!outcome.ok || !changed) return false;
    setApplied({ fix, house: changed });
    showTest(fix.after);
    return true;
  }

  return {
    tests, apply, undo,
    /** The last fix, until the house changes again. */
    applied: applied && applied.house === house ? applied.fix : null,
    toggle: (id: TestId) => showTest(activeTest?.testId === id ? null : tests.find(({ result }) => result.testId === id)?.result ?? null),
    shownId: activeTest?.testId ?? null,
  };
}
