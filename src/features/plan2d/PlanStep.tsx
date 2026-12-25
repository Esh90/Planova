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
  /** Back to the conversation, to describe a change in words, when there is no chat beside the plan. */
  onAskForChanges?: () => void;
  /**
   * A chat that changes this plan, shown beside it in place of the details. Every change it makes is
   * drawn on the plan straight away, so the family sees it happen.
   */
  changeChat?: { chat: ReactNode; canUndo: boolean; onUndo: () => void };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className="text-sm font-semibold text-navy-900">{title}</h2>{children}</section>;
}

const LIST = "mt-2 space-y-1.5 text-sm leading-relaxed text-navy-400";

/** Step 3: check the floor plan and approve it. */
export function PlanStep({ house, assumptions, onApprove, onBack, layouts, settings, onAskForChanges, changeChat }: PlanStepProps) {
  const [focusId, setFocusId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [chatting, setChatting] = useState(false);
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
  if (chatting && changeChat) {
    return (
      <Stage tall panel={(
        <aside className="flex h-full min-h-0 flex-col bg-white">
          <div className="flex items-center gap-2 border-b border-navy-50 px-5 py-3 lg:px-7">
            <h1 className="text-lg font-semibold text-navy-900">Ask for changes</h1>
            <Button size="small" variant="quiet" className="ml-auto" disabled={!changeChat.canUndo} onClick={changeChat.onUndo}><Icon name="undo" className="size-4" />Undo</Button>
            <Button size="small" variant="outline" onClick={() => setChatting(false)}>Done</Button>
          </div>
          <div className="min-h-0 flex-1">{changeChat.chat}</div>
          <div className="shrink-0 border-t border-navy-50 px-5 py-4 lg:px-7">{approve}</div>
        </aside>
      )}>
        <div className="absolute inset-0 p-2 lg:p-3"><FloorPlan house={house} drawn /></div>
      </Stage>
    );
  }
  const notes = planNotes(house);
  const askForChanges = changeChat ? () => setChatting(true) : onAskForChanges;
  const panel = (
      <Panel title="Your floor plan" intro="Point at or tap a room to find it on the plan. You can still change everything after you walk through it."
        footer={(
          <>
            {approve}
            <div className="flex gap-2">
              <Button variant="quiet" className="flex-1" onClick={settings ? () => setEditing(true) : onBack}>Change my answers</Button>
              {askForChanges && <Button variant="quiet" className="flex-1" onClick={askForChanges}>Ask for changes</Button>}
            </div>
          </>
        )}>
        {/* What didn't fit comes first, so nobody has to go looking for it. */}
        {settings && settings.shortfalls.length > 0 && (
          <div role="status" className="rounded-xl border border-problem/30 bg-problem/5 px-4 py-3 text-sm text-navy-900">
            <p className="font-semibold">This plot can’t hold everything you asked for</p>
            <ul className="mt-1 list-disc pl-5 text-navy-500">{settings.shortfalls.map((note) => <li key={note}>{note}</li>)}</ul>
            <p className="mt-1.5 text-navy-500">Ask for changes, or change your answers: two floors, fewer rooms or a larger plot.</p>
          </div>
        )}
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
