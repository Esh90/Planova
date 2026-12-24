"use client";

import { type ReactNode, useState } from "react";
import type { Brief, House } from "@/core/contracts";
import { Button, classNames, Icon, Panel, Stage } from "@/ui";
import { formatFeet } from "@/ui/units";
import { type LayoutChoice, LayoutPicker } from "@/features/world/layouts/LayoutPicker";
import { isOutdoor, planNotes } from "./drawing";
import { FloorPlan } from "./FloorPlan";
import { PlanSettings } from "./PlanSettings";

interface PlanStepProps {
  house: House;
  /** Things the user didn't mention, such as "Cars: Sedan". */
  assumptions: string[];
  onApprove: () => void;
  onBack: () => void;
  /** Other layouts made for the same plot and family, to choose from before approving. */
  layouts?: LayoutChoice;
  /** The counts and choices behind the plan, to change in place; each change redraws the plan. */
  settings?: { brief: Brief; onChange: (next: Brief) => void; shortfalls: string[] };
  /** Back to the conversation, to describe a change in words. */
  onAskForChanges?: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className="text-sm font-semibold text-navy-900">{title}</h2>{children}</section>;
}

const LIST = "mt-2 space-y-1.5 text-sm leading-relaxed text-navy-400";

/** Step 3: check the floor plan and approve it. */
export function PlanStep({ house, assumptions, onApprove, onBack, layouts, settings, onAskForChanges }: PlanStepProps) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const approve = <Button variant="primary" className="w-full" onClick={onApprove}>Approve and build in 3D<Icon name="arrowRight" /></Button>;
  if (editing && settings) {
    return (
      <Stage tall panel={(
        <Panel title="Adjust your plan" intro="Every change redraws your plan straight away, so you can see what fits."
          footer={<>{approve}<Button variant="quiet" className="w-full" onClick={() => setEditing(false)}>Done</Button></>}>
          <PlanSettings {...settings} />
        </Panel>
      )}>
        <div className="absolute inset-0 p-2 lg:p-3"><FloorPlan house={house} /></div>
      </Stage>
    );
  }
  const notes = planNotes(house);
  const panel = (
      <Panel title="Your floor plan" intro="Point at or tap a room to find it on the plan. You can still change everything after you walk through it."
        footer={(
          <>
            {approve}
            <div className="flex gap-2">
              <Button variant="quiet" className="flex-1" onClick={settings ? () => setEditing(true) : onBack}>Change my answers</Button>
              {onAskForChanges && <Button variant="quiet" className="flex-1" onClick={onAskForChanges}>Ask for changes</Button>}
            </div>
          </>
        )}>
        {layouts && layouts.options.length > 1 && <Section title="Layouts for your plot"><LayoutPicker {...layouts} /></Section>}
        <Section title="Rooms">
          <ul className="mt-2 divide-y divide-navy-50 text-sm">
            {house.rooms.filter((room) => !isOutdoor(room)).map(({ id, label, w, d }) => (
              <li key={id} onPointerEnter={() => setFocusId(id)} onPointerLeave={() => setFocusId(null)}
                className={classNames("-mx-2 flex justify-between gap-4 rounded-md px-2 py-2 transition-colors", focusId === id && "bg-sand-100")}>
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
  );
  return (
    <Stage tall panel={panel}>
      <div className="absolute inset-0 p-2 lg:p-3"><FloorPlan house={house} drawn focusId={focusId} onFocus={setFocusId} /></div>
    </Stage>
  );
}
