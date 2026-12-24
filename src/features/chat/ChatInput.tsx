"use client";

import { type FormEvent, useState } from "react";
import { useDictation } from "@/features/voice";
import { MAX_MESSAGE_LENGTH } from "@/server/ai/protocol";
import { Button, Notice } from "@/ui";

interface ChatInputProps { busy: boolean; placeholder: string; onSend: (text: string) => void }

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
      <form onSubmit={submit} className="flex gap-2">
        <input value={speaking ? words : text} onChange={(event) => setText(event.target.value)} readOnly={speaking} maxLength={MAX_MESSAGE_LENGTH}
          aria-label="Your message" placeholder={status === "listening" ? "Listening. Speak now" : speaking ? "One moment" : placeholder}
          className="min-w-0 flex-1 rounded-lg border border-navy-100 bg-white px-3 py-2" />
        {speaking
          ? <Button type="submit" variant="navy" disabled={status !== "listening"}>{status === "finishing" ? "Sending" : "Stop and send"}</Button>
          : (
            <>
              <Button onClick={start} disabled={busy}>Speak</Button>
              <Button type="submit" variant="navy" disabled={busy || !text.trim()}>Send</Button>
            </>
          )}
      </form>
      {problem && <Notice>{problem}</Notice>}
    </div>
  );
}
