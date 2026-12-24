"use client";

import { type FormEvent, useState } from "react";
import { useDictation } from "@/features/voice";
import { MAX_MESSAGE_LENGTH } from "@/server/ai/protocol";
import { classNames, Icon, Notice } from "@/ui";

interface ChatInputProps { busy: boolean; placeholder: string; onSend: (text: string) => void }

const ACTION = "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-semibold transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sand-500 disabled:cursor-not-allowed disabled:opacity-40";
const SOLID = "bg-navy-500 text-white enabled:hover:bg-navy-700";

/** Typing and speaking share one box: live words appear in it, then go through the same chat. */
export function ChatInput({ busy, placeholder, onSend }: ChatInputProps) {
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
      <form onSubmit={submit} className={classNames("flex items-center gap-1 rounded-lg border bg-white p-1.5 transition-colors focus-within:border-navy-500", speaking ? "border-navy-500" : "border-navy-100")}>
        <input value={speaking ? words : text} onChange={(event) => setText(event.target.value)} readOnly={speaking} maxLength={MAX_MESSAGE_LENGTH}
          aria-label="Your message" placeholder={status === "listening" ? "Listening. Speak now" : speaking ? "One moment" : placeholder}
          className="min-h-10 min-w-0 flex-1 bg-transparent px-2.5 text-navy-900 outline-none placeholder:text-navy-400" />
        {speaking
          ? <button type="submit" className={classNames(ACTION, SOLID)} disabled={status !== "listening"}><Icon name="stop" className="size-4" />{status === "finishing" ? "Sending" : "Stop and send"}</button>
          : (
            <>
              <button type="button" className={classNames(ACTION, "text-navy-500 enabled:hover:bg-navy-50")} onClick={start} disabled={busy}><Icon name="mic" className="size-4" />Speak</button>
              <button type="submit" className={classNames(ACTION, SOLID)} disabled={busy || !text.trim()}>Send<Icon name="arrowUp" className="size-4" /></button>
            </>
          )}
      </form>
      {problem && <Notice>{problem}</Notice>}
    </div>
  );
}
