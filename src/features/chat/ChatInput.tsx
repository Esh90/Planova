"use client";

import { type FormEvent, useState } from "react";
import { useDictation } from "@/features/voice";
import { MAX_MESSAGE_LENGTH } from "@/server/ai/protocol";
import { classNames, Icon, Notice } from "@/ui";

interface ChatInputProps { large?: boolean; busy: boolean; placeholder: string; onSend: (text: string) => void }

const ACTION = "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-semibold transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sand-500 disabled:cursor-not-allowed";
const SOLID = "bg-navy-500 text-white enabled:hover:bg-navy-700 disabled:bg-navy-50 disabled:text-navy-400";

/** Typing and speaking share one box: live words appear in it, then go through the same chat. */
export function ChatInput({ large = false, busy, placeholder, onSend }: ChatInputProps) {
  const [text, setText] = useState("");
  const { status, words, problem, start, stop } = useDictation((spoken) => onSend(spoken.slice(0, MAX_MESSAGE_LENGTH)));
  const speaking = status !== "idle";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (speaking) return stop();
    if (busy || !text.trim()) return;
    onSend(text);
    setText("");
  }

  return (
    <div className="space-y-2">
      {large && speaking && (
        <p className="mb-3 min-h-[1.2em] text-balance rounded-3xl bg-navy-900/90 px-5 py-4 text-2xl font-medium leading-[1.2] tracking-[-0.015em] text-sand-200 lg:px-7 lg:py-6 lg:text-[2.25rem]">
          {words || (status === "listening" ? "I’m listening…" : "One moment…")}
        </p>
      )}
      <form onSubmit={submit} className={classNames("flex items-center gap-1 rounded-lg border bg-white p-1.5 transition-colors focus-within:border-navy-500", large && "rounded-2xl p-2 shadow-2xl", speaking && large && "ring-8 ring-sand-400/30", speaking ? "border-navy-500" : "border-navy-100")}>
        <input value={speaking ? words : text} onChange={(event) => setText(event.target.value)} readOnly={speaking} maxLength={MAX_MESSAGE_LENGTH}
          aria-label="Your message" placeholder={status === "listening" ? "Listening. Speak now" : speaking ? "One moment" : placeholder}
          className={classNames("min-h-10 min-w-0 flex-1 bg-transparent px-2.5 text-navy-900 outline-none placeholder:text-navy-400", large && "text-[17px]")} />
        {speaking
          ? <button type="submit" className={classNames(ACTION, SOLID)} disabled={status !== "listening"}><Icon name="stop" className="size-4" />{status === "finishing" ? "Sending" : "Stop and send"}</button>
          : (
            <>
              <button type="button" className={classNames(ACTION, "text-navy-500 enabled:hover:bg-navy-50 disabled:text-navy-300")} onClick={start} disabled={busy}><Icon name="mic" className="size-5 sm:size-4" /><span className="max-sm:sr-only">Speak</span></button>
              <button type="submit" className={classNames(ACTION, SOLID)} disabled={busy || !text.trim()}>Send<Icon name="arrowUp" className="size-4" /></button>
            </>
          )}
      </form>
      {problem && <Notice>{problem}</Notice>}
    </div>
  );
}
