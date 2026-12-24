import type { House, HousePatch, TestContext, TestResult } from "@/core/contracts";

/** An idea for a fix. It is shown only after the tests prove it. */
export interface Candidate {
  patch: HousePatch;
  title: string;
  tradeoff: string;
}

/** Suggests changes, best first, for one failed test. */
export type FixFinder = (house: House, failed: TestResult, context: TestContext) => Candidate[];
