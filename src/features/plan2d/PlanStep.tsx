import type { House } from "@/core/contracts";
import { Button } from "@/ui";
import { planNotes } from "./drawing";
import { FloorPlan } from "./FloorPlan";

interface PlanStepProps {
  house: House;
  /** Things the user didn't mention, such as "Cars: Sedan". */
  assumptions: string[];
  onApprove: () => void;
  onBack: () => void;
}

/** Step 3: check the floor plan and approve it. */
export function PlanStep({ house, assumptions, onApprove, onBack }: PlanStepProps) {
  const notes = planNotes(house);
  return (
    <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[1fr_24rem] lg:grid-rows-1">
      <div className="min-h-0 bg-white p-3"><FloorPlan house={house} /></div>
      <aside className="max-h-[45dvh] space-y-5 overflow-y-auto border-t border-navy-100 bg-sand-50 p-5 lg:max-h-none lg:border-l lg:border-t-0">
        <h1 className="text-2xl font-bold">Your floor plan</h1>
        <p className="text-navy-400">Check the rooms and sizes. You can still change everything after you walk through it.</p>
        <div className="space-y-2">
          <Button variant="primary" className="w-full" onClick={onApprove}>Approve and build in 3D</Button>
          <Button className="w-full" onClick={onBack}>Change my answers</Button>
        </div>
        {assumptions.length > 0 && (
          <section>
            <h2 className="font-semibold">Assumed, because you didn&apos;t say</h2>
            <ul className="mt-1 list-disc pl-5 text-sm text-navy-400">{assumptions.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        )}
        {notes.length > 0 && (
          <section>
            <h2 className="font-semibold">Notes</h2>
            <ul className="mt-1 list-disc pl-5 text-sm text-navy-400">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
          </section>
        )}
        <p className="text-xs text-navy-400">Concept plan. Not for construction. Have a licensed engineer or architect check it.</p>
      </aside>
    </div>
  );
}
