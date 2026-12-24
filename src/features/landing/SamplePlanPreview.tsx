import { runTests } from "@/core/family-tests";
import { sampleBrief, sampleHouse, sampleNeighbours } from "@/core/fixtures";
import { PlanDrawing } from "@/features/plan2d/PlanDrawing";

const FIXED_DATE = new Date("2026-12-21T12:00:00Z");

/** The sample floor plan with a real test result drawn on it. */
export function SamplePlanPreview() {
  const problem = runTests(sampleHouse, { neighbours: sampleNeighbours, brief: sampleBrief, date: FIXED_DATE })
    .find(({ testId }) => testId === "guestPrivacy");
  return (
    <figure className="mx-auto w-full max-w-sm rounded-xl bg-sand-50 p-4 text-navy-900">
      <div className="h-[28rem]"><PlanDrawing house={sampleHouse} floor={0} test={problem} /></div>
      {problem && (
        <figcaption className="mt-2 text-sm"><strong className="text-problem">✕ Problem:</strong> {problem.title}. {problem.detail}</figcaption>
      )}
    </figure>
  );
}
