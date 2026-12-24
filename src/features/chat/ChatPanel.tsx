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
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {lines.map(({ id, role, text }) => (
          <p key={id} className={classNames("w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5",
            role === "user" ? "ml-auto bg-navy-500 text-white" : "border border-navy-50 bg-white text-navy-900")}>{id === GREETING_ID ? greeting ?? text : text}</p>
        ))}
        {busy && lines.at(-1)?.role === "user" && <p className="px-1 text-sm text-navy-400">Planova is thinking…</p>}
        {unavailable && <Notice>The assistant isn&apos;t available right now. The form and buttons still work.</Notice>}
        {failed && <Notice>That message didn&apos;t go through. Please try again, or use the form.</Notice>}
        <div ref={end} />
      </div>
      <div className="space-y-2 border-t border-navy-50 bg-sand-50 p-3 sm:space-y-3 sm:p-4">
        {!busy && suggestions.length > 0 && (
          <div className="flex gap-2 overflow-x-auto *:shrink-0 sm:flex-wrap sm:overflow-visible" aria-label="Quick replies" role="group">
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
