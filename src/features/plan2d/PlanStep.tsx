import type { ReactNode } from "react";
import type { House } from "@/core/contracts";
import { Button, Icon, Panel } from "@/ui";
import { formatFeet } from "@/ui/units";
import { isOutdoor, planNotes } from "./drawing";
import { FloorPlan } from "./FloorPlan";

interface PlanStepProps {
  house: House;
  /** Things the user didn't mention, such as "Cars: Sedan". */
  assumptions: string[];
  onApprove: () => void;
  onBack: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className="text-sm font-semibold text-navy-900">{title}</h2>{children}</section>;
}

const LIST = "mt-2 space-y-1.5 text-sm leading-relaxed text-navy-400";

/** Step 3: check the floor plan and approve it. */
export function PlanStep({ house, assumptions, onApprove, onBack }: PlanStepProps) {
  const notes = planNotes(house);
  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-1">
      <div className="min-h-0 bg-sand-50 p-3 lg:p-8"><FloorPlan house={house} /></div>
      <Panel title="Your floor plan" intro="Check the rooms and sizes. You can still change everything after you walk through it."
        footer={(
          <>
            <Button variant="primary" className="w-full" onClick={onApprove}>Approve and build in 3D<Icon name="arrowRight" /></Button>
            <Button variant="quiet" className="w-full" onClick={onBack}>Change my answers</Button>
          </>
        )}>
        <Section title="Rooms">
          <ul className="mt-2 divide-y divide-navy-50 text-sm">
            {house.rooms.filter((room) => !isOutdoor(room)).map(({ id, label, w, d }) => (
              <li key={id} className="flex justify-between gap-4 py-2">
                <span className="text-navy-900">{label}</span>
                <span className="text-right text-navy-400">{formatFeet(w)} × {formatFeet(d)} ({w.toFixed(1)} × {d.toFixed(1)} m)</span>
              </li>
            ))}
          </ul>
        </Section>
        {assumptions.length > 0 && (
          <Section title="Assumed, because you didn’t say"><ul className={LIST}>{assumptions.map((item) => <li key={item}>{item}</li>)}</ul></Section>
        )}
        {notes.length > 0 && <Section title="Notes"><ul className={LIST}>{notes.map((note) => <li key={note}>{note}</li>)}</ul></Section>}
        <p className="text-xs leading-relaxed text-navy-400">Concept plan. Not for construction. Have a licensed engineer or architect check it.</p>
      </Panel>
    </div>
  );
}
