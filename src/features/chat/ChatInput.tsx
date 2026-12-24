"use client";

import { type FormEvent, useState } from "react";
import { MAX_MESSAGE_LENGTH } from "@/server/ai/protocol";
import { Button } from "@/ui";

interface ChatInputProps { busy: boolean; placeholder: string; onSend: (text: string) => void }

export function ChatInput({ busy, placeholder, onSend }: ChatInputProps) {
  const [text, setText] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !text.trim()) return;
    onSend(text);
    setText("");
  }
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input value={text} onChange={(event) => setText(event.target.value)} maxLength={MAX_MESSAGE_LENGTH} aria-label="Your message"
        placeholder={placeholder} className="min-w-0 flex-1 rounded-lg border border-navy-100 bg-white px-3 py-2" />
      <Button type="submit" variant="navy" disabled={busy || !text.trim()}>Send</Button>
    </form>
  );
}
