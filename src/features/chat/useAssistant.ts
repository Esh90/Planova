"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState } from "react";
import type { ChatEvent, ChatMessage, ChatRequest, Topic } from "@/server/ai/protocol";
import { generateHouse } from "@/core/layout/generateHouse";
import { useProject } from "@/store/project";
import { completeBrief } from "./briefFacts";
import { messageText } from "./messageText";
import { nextOpenTopic, QUESTIONS } from "./questions";

export const GREETING_ID = "greeting";
const GREETING: ChatMessage = {
  id: GREETING_ID, role: "assistant",
  parts: [{ type: "text", text: "Hi! Tell me about your home, the way you'd tell a friend. Who will live in it?" }],
};
const MAX_SENT_MESSAGES = 40;
const MAX_SENT_NEIGHBOURS = 80;
const THROTTLE_MS = 40;

function requestBody(messages: ChatMessage[]): ChatRequest {
  const { brief, house, neighbours, plot } = useProject.getState();
  return {
    messages: messages.slice(-MAX_SENT_MESSAGES).flatMap((message) => {
      const text = messageText(message);
      return text && message.role !== "system" ? [{ role: message.role, text }] : [];
    }),
    brief, house, neighbours: neighbours.slice(0, MAX_SENT_NEIGHBOURS), plot,
  };
}

const transport = new DefaultChatTransport<ChatMessage>({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ messages }) => ({ body: requestBody(messages) }),
});

export interface ChatLine { id: string; role: "user" | "assistant"; text: string }

export interface Assistant {
  lines: ChatLine[];
  busy: boolean;
  topic: Topic | null;
  ready: boolean;
  /** No AI provider answered, so the form should be offered. */
  unavailable: boolean;
  failed: boolean;
  /** What went wrong, in words the server gave, when it said. */
  failure: string | null;
  send: (text: string) => void;
}

/** The reason the server gave for refusing a message, such as too many messages, if it sent one. */
function serverWords(text: string): string | null {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" && "message" in parsed && typeof parsed.message === "string" ? parsed.message : null;
  } catch {
    // Not JSON, so the server sent no reason to show; the chat says the message didn't go through.
    return null;
  }
}

/** One conversation for the whole studio. Edits and answers go straight to the project store. */
export function useAssistant(): Assistant {
  const [topic, setTopic] = useState<Topic | null>("people");
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  function handle(event: ChatEvent) {
    const project = useProject.getState();
    if (event.type === "data-brief") {
      project.updateBrief(event.data.update);
      setTopic(event.data.nextTopic ?? null);
      // Once there is a house, a change to what shapes it redraws it at once, in the plan and in 3D.
      const shapesHouse = Object.keys(event.data.update).some((key) => key !== "guestsVisitOften");
      const { plot, house, brief } = useProject.getState();
      if (house && plot && shapesHouse) project.setHouse(generateHouse(plot, completeBrief(brief)));
    } else if (event.type === "data-ready") {
      setReady(true);
      setTopic("ready");
    } else if (event.type === "data-patch") {
      const result = project.patchHouse(event.data);
      if (!result.ok) console.warn("An accepted change could not be applied", result.error);
    } else {
      setUnavailable(true);
    }
  }

  const { messages, sendMessage, status, error, clearError } = useChat<ChatMessage>({
    transport, messages: [GREETING], throttle: THROTTLE_MS, onData: (part) => handle(part as ChatEvent),
  });
  const busy = status === "submitted" || status === "streaming";

  const lines = messages.flatMap((message, index): ChatLine[] => {
    if (message.role === "system") return [];
    let text = messageText(message);
    const stoppedEarly = !text && !busy && !unavailable && index === messages.length - 1 && message.role === "assistant";
    if (stoppedEarly) {
      const { house, brief } = useProject.getState();
      text = house ? "I couldn't finish that. Please try again." : QUESTIONS[nextOpenTopic(brief)].text;
    }
    return text ? [{ id: message.id, role: message.role, text }] : [];
  });

  const send = (text: string) => {
    if (busy || !text.trim()) return;
    setTopic(null);
    setUnavailable(false);
    clearError();
    void sendMessage({ text: text.trim() });
  };
  return { lines, busy, topic, ready, unavailable, failed: error !== undefined, failure: error ? serverWords(error.message) : null, send };
}
