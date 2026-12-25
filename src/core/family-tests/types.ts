import type { House, TestContext, TestResult } from "@/core/contracts";

/** One test per file. Register it in index.ts and nothing else needs to change. */
export type FamilyTest = (house: House, context: TestContext) => TestResult;
