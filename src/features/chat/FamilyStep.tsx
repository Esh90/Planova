"use client";

import { useState } from "react";
import { useProject } from "@/store/project";
import { Button, Icon, Panel } from "@/ui";
import { BriefPanel } from "./BriefPanel";
import { ChatPanel } from "./ChatPanel";
import { GuidedForm } from "./GuidedForm";
import { QUESTIONS } from "./questions";
import type { Assistant } from "./useAssistant";

const DRAW = QUESTIONS.ready.replies[0];

/** Step 2: describe the family by chat, voice or form. All three fill the same brief. */
export function FamilyStep({ assistant, onDraw }: { assistant: Assistant; onDraw: () => void }) {
  const { brief, updateBrief } = useProject();
  const [wantsForm, setWantsForm] = useState(false);
  const { topic, ready, unavailable } = assistant;
  const showForm = wantsForm || unavailable;

  return (
    <div className="grid h-full min-h-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-1">
      <div className="flex min-h-0 min-w-0 flex-col bg-sand-50">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-x-3 px-5 pt-5 lg:pt-10">
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-navy-900 lg:text-4xl">Tell me about your family</h1>
          {!unavailable && (
            <Button variant="quiet" size="small" className="-mx-3.5" onClick={() => setWantsForm(!wantsForm)}>{wantsForm ? "Back to chat" : "Use a form instead"}</Button>
          )}
        </div>
        <div className="min-h-0 flex-1">
          {showForm ? (
            <div className="h-full overflow-y-auto"><div className="mx-auto max-w-2xl px-5 py-6">
              {unavailable && <p className="mb-5 text-navy-400">The assistant isn&apos;t available right now, so here is a short form instead.</p>}
              <GuidedForm brief={brief} onChange={updateBrief} />
            </div></div>
          ) : (
            <ChatPanel assistant={assistant} placeholder="Type your answer" suggestions={topic ? QUESTIONS[topic].replies : [DRAW]}
              onSuggestion={(text) => { if (text === DRAW) onDraw(); return text === DRAW; }} />
          )}
        </div>
      </div>
      <Panel title="What I know so far" intro={<>{ready ? "I have enough to start." : "You can draw at any time."} Anything marked &ldquo;assumed&rdquo; is a default you can change.</>}
        footer={<Button variant="primary" className="w-full" onClick={onDraw}>Draw my floor plan<Icon name="arrowRight" /></Button>}>
        <BriefPanel brief={brief} />
      </Panel>
    </div>
  );
}
