import type { TestResult } from "@/core/contracts";
import { classNames, Icon, type IconName } from "@/ui";

const BADGES: Record<TestResult["status"], { icon: IconName; label: string; text: string; disc: string }> = {
  fail: { icon: "close", label: "Problem", text: "text-problem", disc: "bg-problem text-white" },
  warn: { icon: "alert", label: "Check this", text: "text-sand-900", disc: "bg-sand-200 text-sand-900" },
  pass: { icon: "check", label: "Good", text: "text-fixed", disc: "bg-fixed text-white" },
  "not-applicable": { icon: "minus", label: "Not needed", text: "text-navy-400", disc: "bg-navy-50 text-navy-400" },
};

/** Always an icon and a word, never colour alone. */
export function StatusBadge({ status, label }: { status: TestResult["status"]; label?: string }) {
  const badge = BADGES[status];
  return (
    <span className={classNames("inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold", badge.text)}>
      <span className={classNames("grid size-5 place-items-center rounded-full", badge.disc)}>
        <Icon name={badge.icon} className="size-3 stroke-[3]" />
      </span>
      {label ?? badge.label}
    </span>
  );
}
