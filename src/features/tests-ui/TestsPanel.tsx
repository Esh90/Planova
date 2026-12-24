"use client";

import { useState } from "react";
import { Notice } from "@/ui";
import { TestCard } from "./TestCard";
import { useFamilyTests } from "./useFamilyTests";

/** Every family test for the current house, with proven fixes. */
export function TestsPanel() {
  const { tests, applied, shownId, toggle, apply, undo } = useFamilyTests();
  const [failedToApply, setFailedToApply] = useState(false);
  const problems = tests.filter(({ result }) => result.status === "fail").length;
  return (
    <section aria-labelledby="tests-title" className="space-y-4">
      <div>
        <h2 id="tests-title" className="text-xl font-bold">
          {problems === 0 ? "No problems found" : problems === 1 ? "1 problem found" : `${problems} problems found`}
        </h2>
        <p className="mt-1 text-sm text-navy-400">AI suggests. Geometry proves. Each result is measured on your floor plan.</p>
      </div>
      <div className="space-y-3" aria-live="polite">
        {tests.map(({ result, fixes }) => (
          <TestCard key={result.testId} result={result} fixes={fixes} shown={shownId === result.testId}
            applied={applied?.after.testId === result.testId ? applied : null}
            onShow={() => toggle(result.testId)} onApply={(fix) => setFailedToApply(!apply(fix))} onUndo={undo} />
        ))}
      </div>
      {failedToApply && <Notice>That change couldn&apos;t be made. Your house is unchanged.</Notice>}
      <p className="text-xs text-navy-400">
        The limits are Planova&apos;s own design choices, not building regulations. Neighbour windows, heights and a 7 ft
        boundary wall are estimates, and car sizes are typical ones.
      </p>
    </section>
  );
}
