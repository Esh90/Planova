"use client";

import { useState } from "react";
import { useProject } from "@/store/project";
import { Button } from "@/ui";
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
    <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[1fr_24rem] lg:grid-rows-1">
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-navy-50 px-4 py-3">
          <h1 className="text-xl font-bold">Tell me about your family</h1>
          {!unavailable && (
            <Button variant="quiet" size="small" onClick={() => setWantsForm(!wantsForm)}>{wantsForm ? "Back to chat" : "Use a form instead"}</Button>
          )}
        </div>
        <div className="min-h-0 flex-1">
          {showForm ? (
            <div className="h-full overflow-y-auto p-4">
              {unavailable && <p className="mb-5 text-navy-400">The assistant isn&apos;t available right now, so here is a short form instead.</p>}
              <GuidedForm brief={brief} onChange={updateBrief} />
            </div>
          ) : (
            <ChatPanel assistant={assistant} placeholder="Type your answer" suggestions={topic ? QUESTIONS[topic].replies : [DRAW]}
              onSuggestion={(text) => { if (text === DRAW) onDraw(); return text === DRAW; }} />
          )}
        </div>
      </div>
      <aside className="max-h-[45dvh] space-y-4 overflow-y-auto border-t border-navy-100 bg-sand-50 p-5 lg:max-h-none lg:border-l lg:border-t-0">
        <Button variant="primary" className="w-full" onClick={onDraw}>Draw my floor plan</Button>
        <p className="text-sm text-navy-400">
          {ready ? "I have enough to start." : "You can draw at any time."} Anything marked &ldquo;assumed&rdquo; is a default you can change.
        </p>
        <BriefPanel brief={brief} />
      </aside>
    </div>
  );
}
