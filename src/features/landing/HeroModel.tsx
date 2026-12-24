"use client";

import { type ReactNode, useState } from "react";
import type { TestResult } from "@/core/contracts";
import { StatusBadge } from "@/features/tests-ui/StatusBadge";
import { Segmented } from "@/ui";

interface View { drawing: ReactNode; test: TestResult }

const OPTIONS = [{ id: "before", label: "As planned" }, { id: "after", label: "With the fix" }] as const;

/** The sample house, before and after a fix that passed every test. */
export function HeroModel({ before, after }: { before: View; after: View }) {
  const [shown, setShown] = useState<"before" | "after">("before");
  const { drawing, test } = shown === "before" ? before : after;
  return (
    <figure>
      <div key={shown}>{drawing}</div>
      <figcaption className="relative mt-4 flex flex-col gap-4 rounded-lg bg-white p-4 text-navy-900 sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0 flex-1" aria-live="polite">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge status={test.status} label={shown === "after" ? "Fixed" : undefined} />
            <p className="font-semibold">{test.title}</p>
          </div>
          <p className="mt-1 text-sm text-navy-400">{test.detail}</p>
        </div>
        <Segmented label="Sample house" value={shown} options={OPTIONS} onChange={setShown} className="shrink-0" />
      </figcaption>
    </figure>
  );
}
