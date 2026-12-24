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
  /** The conversation is the whole screen: light words on the dark stage, with the newest question large. */
  onStage?: boolean;
  /** Handles a suggestion that isn't a message, such as "Draw it now". Return true when handled. */
  onSuggestion?: (text: string) => boolean;
}

const LONG_ANSWER = 160;
/** Both sides of the conversation share one look. The side of the screen shows who is speaking. */
const STAGE_GROUND = "bg-sand-100 text-navy-900";

function lineLook(fromUser: boolean, onStage: boolean, newest: boolean, text: string): string {
  if (!onStage) return classNames("leading-relaxed", fromUser ? "ml-auto max-w-[80%] rounded-lg bg-navy-500 px-4 py-2.5 text-white" : "max-w-[95%] text-navy-900");
  // Every line has its own solid ground, so the photo never runs through the words.
  if (fromUser) return `ml-auto max-w-[80%] rounded-2xl rounded-br-md ${STAGE_GROUND} px-5 py-3 text-[17px] font-medium leading-relaxed`;
  if (!newest) return `max-w-[85%] rounded-2xl rounded-bl-md ${STAGE_GROUND} px-5 py-3 text-[17px] font-medium leading-relaxed`;
  return classNames("text-balance rounded-3xl rounded-bl-md px-5 py-4 font-medium tracking-[-0.015em] lg:px-7 lg:py-6", STAGE_GROUND, text.length > LONG_ANSWER ? "text-xl leading-snug lg:text-2xl" : "text-2xl leading-[1.2] lg:text-[2.25rem]");
}

export function ChatPanel({ assistant, suggestions, placeholder, greeting, onStage = false, onSuggestion }: ChatPanelProps) {
  const { lines, busy, unavailable, failed, send } = assistant;
  const end = useRef<HTMLDivElement>(null);
  const lastText = lines.at(-1)?.text;
  const wide = onStage ? "max-w-3xl lg:px-10" : "max-w-2xl";
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [lastText, busy]);

  return (
    <section aria-label="Chat with Planova" className="flex h-full min-h-0 flex-col">
      <div className={classNames("min-h-0 flex-1 overflow-y-auto", onStage && "flex flex-col [mask-image:linear-gradient(to_bottom,transparent,black_4rem)] [scrollbar-width:none]")}><div className={classNames("mx-auto w-full space-y-5 px-5 py-6", wide, onStage && "mt-auto pt-10")} aria-live="polite">
        {lines.map(({ id, role, text }, index) => (
          <p key={id} className={classNames("w-fit whitespace-pre-wrap transition-all duration-500 starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none", lineLook(role === "user", onStage, index === lines.length - 1, text))}>{id === GREETING_ID ? greeting ?? text : text}</p>
        ))}
        {busy && lines.at(-1)?.role === "user" && <p className={classNames("w-fit animate-pulse motion-reduce:animate-none", onStage ? `rounded-2xl rounded-bl-md ${STAGE_GROUND} px-5 py-3 text-[17px]` : "text-navy-400")}>Planova is thinking…</p>}
        {unavailable && <Notice>The assistant isn&apos;t available right now. The form and buttons still work.</Notice>}
        {failed && <Notice>{assistant.failure ?? "That message didn’t go through. Please try again."}</Notice>}
        <div ref={end} />
      </div></div>
      <div className={classNames("mx-auto w-full space-y-3 px-5 pb-4 pt-2", wide, onStage && "lg:pb-8")}>
        {!busy && suggestions.length > 0 && (
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] *:shrink-0 sm:flex-wrap sm:overflow-visible" aria-label="Quick replies" role="group">
            {suggestions.map((text) => <Chip key={text} onNavy={onStage} onClick={() => { if (!onSuggestion?.(text)) send(text); }}>{text}</Chip>)}
          </div>
        )}
        <ChatInput large={onStage} busy={busy} placeholder={placeholder} onSend={send} />
        <p className={onStage ? "text-sm text-white" : "text-xs text-navy-400"}>
          Voice is sent to Deepgram and chat to an AI provider. We don&apos;t store either on our own servers.
        </p>
      </div>
    </section>
  );
}
