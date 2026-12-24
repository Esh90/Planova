"use client";

import Image from "next/image";
import { useState } from "react";
import { useProject } from "@/store/project";
import { Button, Icon, Panel, Stage } from "@/ui";
import livingRoom from "@/ui/photos/living-room.jpg";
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

  const panel = (
    <Panel title="What I know so far" intro={<>{ready ? "I have enough to start." : "You can draw at any time."} Anything marked &ldquo;assumed&rdquo; is a default you can change.</>}
      footer={<Button variant="primary" className="w-full" onClick={onDraw}>Draw my floor plan<Icon name="arrowRight" /></Button>}>
      <BriefPanel brief={brief} />
    </Panel>
  );

  return (
    <Stage tall panel={panel}>
      <div className="absolute inset-0 overflow-hidden">
        <Image src={livingRoom} alt="" fill sizes="(max-width: 1024px) 200vw, 75vw" placeholder="blur" className="object-cover" />
        <div className="absolute inset-0 bg-navy-900/55" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-navy-900/90 to-transparent" />
      </div>
      <div className="absolute inset-0 flex min-h-0 flex-col">
        <h1 className="sr-only">Tell me about your family</h1>
        {!unavailable && (
          <Button size="small" className="mr-3 mt-3 self-end lg:mr-4 lg:mt-4" onClick={() => setWantsForm(!wantsForm)}>{wantsForm ? "Back to chat" : "Use a form instead"}</Button>
        )}
        {showForm ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-3 lg:px-10 lg:pb-10">
            <div className="mx-auto max-w-2xl rounded-2xl bg-white p-5 lg:p-8">
              {unavailable && <p className="mb-5 text-navy-400">The assistant isn&apos;t available right now, so here is a short form instead.</p>}
              <GuidedForm brief={brief} onChange={updateBrief} />
            </div>
          </div>
        ) : (
          <ChatPanel onStage assistant={assistant} placeholder="Type your answer" suggestions={topic ? QUESTIONS[topic].replies : [DRAW]}
            onSuggestion={(text) => { if (text === DRAW) onDraw(); return text === DRAW; }} />
        )}
      </div>
    </Stage>
  );
}
