import type { House, TestContext, TestResult } from "@/core/contracts";
import { carFit } from "./carFit";
import { guestPrivacy } from "./guestPrivacy";
import { neighbourView } from "./neighbourView";
import type { FamilyTest } from "./types";

/** To add a test: write one file and add it here. */
const FAMILY_TESTS: FamilyTest[] = [guestPrivacy, neighbourView, carFit];

/** Measures the house for this family. Plain geometry, with no AI. */
export function runTests(house: House, context: TestContext): TestResult[] {
  return FAMILY_TESTS.map((test) => test(house, context));
}
