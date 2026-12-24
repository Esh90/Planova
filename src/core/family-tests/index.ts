import type { House, TestContext, TestResult } from "@/core/contracts";
import { guestPrivacyFail, guestPrivacyPass } from "@/core/fixtures";

/** Placeholder until the real tests (A9) replace it. */
export function runTests(house: House, _context: TestContext): TestResult[] {
  const door = house.openings.find((o) => o.id === "d-wash");
  return [door?.between[0] === "hall" ? guestPrivacyPass : guestPrivacyFail];
}
