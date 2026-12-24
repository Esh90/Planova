import type { TestResult, VerifiedFix } from "@/core/contracts";
import { Button, Card, classNames } from "@/ui";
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
    <Card className={classNames("space-y-3", shown && "outline-2 outline-navy-500")}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-navy-400">{QUESTIONS[result.testId]}</p>
        <StatusBadge status={result.status} label={applied ? "Fixed" : undefined} />
      </div>
      <div>
        <h3 className="font-bold">{result.title}</h3>
        <p className="mt-1 text-sm text-navy-400">{result.detail}</p>
      </div>

      {hasEvidence(result) && (
        <Button size="small" aria-pressed={shown} onClick={onShow}>{shown ? "Hide on the house" : "Show me on the house"}</Button>
      )}

      {applied && (
        <div className="rounded-lg border border-navy-50 bg-sand-50 p-3 text-sm">
          <p><span className="font-semibold">Before:</span> {applied.before.title}.</p>
          <p><span className="font-semibold">Now:</span> {applied.after.title}. We ran every test again after this change.</p>
          <Button size="small" className="mt-2" onClick={onUndo}>Undo</Button>
        </div>
      )}

      {result.status === "fail" && fixes.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">{fixes.length === 1 ? "A fix that passed the test" : "Fixes that passed the test"}</p>
          {fixes.map((fix) => (
            <div key={fix.title} className="rounded-lg border border-navy-50 bg-sand-50 p-3">
              <p className="font-semibold">{fix.title}</p>
              <p className="mt-0.5 text-sm text-navy-400">Trade-off: {fix.tradeoff}</p>
              <Button variant="navy" size="small" className="mt-2" onClick={() => onApply(fix)}>Apply this fix</Button>
            </div>
          ))}
        </div>
      )}
      {result.status === "fail" && fixes.length === 0 && (
        <p className="rounded-lg border border-sand-200 bg-sand-50 p-3 text-sm">We couldn&apos;t find a clean fix. Ask your architect about this.</p>
      )}
    </Card>
  );
}
