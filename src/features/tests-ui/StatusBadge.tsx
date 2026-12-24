import type { TestResult } from "@/core/contracts";
import { classNames } from "@/ui";

const BADGES: Record<TestResult["status"], { icon: string; label: string; tone: string }> = {
  fail: { icon: "✕", label: "Problem", tone: "border-problem text-problem" },
  warn: { icon: "!", label: "Check this", tone: "border-sand-700 text-sand-900" },
  pass: { icon: "✓", label: "Good", tone: "border-fixed text-fixed" },
  "not-applicable": { icon: "–", label: "Not needed", tone: "border-navy-300 text-navy-400" },
};

/** Always an icon and a word, never colour alone. */
export function StatusBadge({ status, label }: { status: TestResult["status"]; label?: string }) {
  const badge = BADGES[status];
  return (
    <span className={classNames("inline-flex shrink-0 items-center gap-1 rounded-full border bg-white px-2 py-0.5 text-xs font-bold", badge.tone)}>
      <span aria-hidden="true">{badge.icon}</span>{label ?? badge.label}
    </span>
  );
}
