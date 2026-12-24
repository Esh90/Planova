"use client";

import { useEffect, useRef } from "react";
import { Chip, classNames, Notice } from "@/ui";
import { ChatInput } from "./ChatInput";
import { type Assistant, GREETING_ID } from "./useAssistant";

interface ChatPanelProps {
  assistant: Assistant;
  suggestions: string[];
  placeholder: string;
  /** Replaces the first greeting, once the conversation is about something else. */
  greeting?: string;
  /** Handles a suggestion that isn't a message, such as "Draw it now". Return true when handled. */
  onSuggestion?: (text: string) => boolean;
}

export function ChatPanel({ assistant, suggestions, placeholder, greeting, onSuggestion }: ChatPanelProps) {
  const { lines, busy, unavailable, failed, send } = assistant;
  const end = useRef<HTMLDivElement>(null);
  const lastText = lines.at(-1)?.text;
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [lastText, busy]);

  return (
    <section aria-label="Chat with Planova" className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto"><div className="mx-auto w-full max-w-2xl space-y-5 px-5 py-6" aria-live="polite">
        {lines.map(({ id, role, text }) => (
          <p key={id} className={classNames("w-fit whitespace-pre-wrap leading-relaxed",
            role === "user" ? "ml-auto max-w-[80%] rounded-lg bg-navy-500 px-4 py-2.5 text-white" : "max-w-[95%] text-navy-900")}>{id === GREETING_ID ? greeting ?? text : text}</p>
        ))}
        {busy && lines.at(-1)?.role === "user" && <p className="animate-pulse text-navy-400 motion-reduce:animate-none">Planova is thinking…</p>}
        {unavailable && <Notice>The assistant isn&apos;t available right now. The form and buttons still work.</Notice>}
        {failed && <Notice>That message didn&apos;t go through. Please try again, or use the form.</Notice>}
        <div ref={end} />
      </div></div>
      <div className="mx-auto w-full max-w-2xl space-y-3 px-5 pb-4 pt-2">
        {!busy && suggestions.length > 0 && (
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] *:shrink-0 sm:flex-wrap sm:overflow-visible" aria-label="Quick replies" role="group">
            {suggestions.map((text) => <Chip key={text} onClick={() => { if (!onSuggestion?.(text)) send(text); }}>{text}</Chip>)}
          </div>
        )}
        <ChatInput busy={busy} placeholder={placeholder} onSend={send} />
        <p className="text-xs text-navy-400">
          Voice is sent to Deepgram and chat to an AI provider. We don&apos;t store either on our own servers.
        </p>
      </div>
    </section>
  );
}
