import { Color } from "three";
import type { TestResult } from "@/core/contracts";

/** Brand variables in ui/tokens.css, the only place colours are defined. */
const STATUS_VARIABLE: Record<TestResult["status"], string> = {
  fail: "--color-problem",
  warn: "--color-sand-500",
  pass: "--color-fixed",
  "not-applicable": "--color-navy-300",
};

/** The brand colour for a test status, read from the page's CSS variables. */
export function statusColor(status: TestResult["status"]): Color {
  const value = typeof document === "undefined"
    ? ""
    : getComputedStyle(document.documentElement).getPropertyValue(STATUS_VARIABLE[status]).trim();
  // three.js parses the hex string from the stylesheet; nothing here hard-codes a colour.
  return value ? new Color(value) : new Color().setScalar(0.5);
}

/** Words that always go with the colour, so status never depends on colour alone. */
export const STATUS_WORD: Record<TestResult["status"], string> = {
  fail: "Problem", warn: "Check", pass: "Fixed", "not-applicable": "Not tested",
};
export const STATUS_ICON: Record<TestResult["status"], string> = {
  fail: "✗", warn: "!", pass: "✓", "not-applicable": "–",
};
