import type { TestResult, VerifiedFix } from "@/core/contracts";
import { Button } from "@/ui";
import { StatusBadge } from "./StatusBadge";
import type { CheckedTest } from "./useFamilyTests";

interface TestCardProps extends CheckedTest {
  shown: boolean;
  applied: VerifiedFix | null;
  onShow: () => void;
  onApply: (fix: VerifiedFix) => void;
  onUndo: () => void;
}

const QUESTIONS: Record<TestResult["testId"], string> = {
  guestPrivacy: "Your guest",
  neighbourView: "Your neighbour",
  carFit: "Your car",
  sunlight: "Your sunlight",
  elderAccess: "Your elders",
};

const hasEvidence = ({ evidence }: TestResult) => Boolean(evidence.path?.length || evidence.rays?.length || evidence.roomIds?.length);

export function TestCard({ result, fixes, shown, applied, onShow, onApply, onUndo }: TestCardProps) {
  return (
    <article className="space-y-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-navy-400">{QUESTIONS[result.testId]}</p>
        <StatusBadge status={result.status} label={applied ? "Fixed" : undefined} />
      </div>
      <div>
        <h3 className="text-lg font-semibold leading-snug tracking-[-0.01em] text-navy-900">{result.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-navy-400">{result.detail}</p>
      </div>

      {hasEvidence(result) && (
        <Button size="small" variant={shown ? "navy" : "outline"} aria-pressed={shown} onClick={onShow}>{shown ? "Hide on the house" : "Show me on the house"}</Button>
      )}

      {applied && (
        <div className="rounded-md bg-sand-50 p-4 text-sm leading-relaxed">
          <p><span className="font-semibold">Before:</span> {applied.before.title}.</p>
          <p><span className="font-semibold">Now:</span> {applied.after.title}. We ran every test again after this change.</p>
          <Button size="small" className="mt-3" onClick={onUndo}>Undo</Button>
        </div>
      )}

      {result.status === "fail" && fixes.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">{fixes.length === 1 ? "A fix that passed the test" : "Fixes that passed the test"}</p>
          {fixes.map((fix) => (
            <div key={fix.title} className="rounded-md bg-sand-50 p-4">
              <p className="font-semibold text-navy-900">{fix.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-navy-400">Trade-off: {fix.tradeoff}</p>
              <Button variant="navy" size="small" className="mt-3" onClick={() => onApply(fix)}>Apply this fix</Button>
            </div>
          ))}
        </div>
      )}
      {result.status === "fail" && fixes.length === 0 && (
        <p className="rounded-md bg-sand-50 p-4 text-sm">We couldn&apos;t find a clean fix. Ask your architect about this.</p>
      )}
    </article>
  );
}
