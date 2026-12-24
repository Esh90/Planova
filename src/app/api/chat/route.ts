import { createUIMessageStream, createUIMessageStreamResponse, toUIMessageStream } from "ai";
import { type ChatMessage, ChatRequest } from "@/server/ai/protocol";
import { configuredProviders } from "@/server/ai/providers";
import { streamReply } from "@/server/ai/reply";
import { createRateLimit, visitorOf } from "@/server/rateLimit";
import { readJson } from "@/server/readJson";

export const maxDuration = 45;

const MAX_BODY_LENGTH = 100_000;
const CALLS_PER_HOUR = 30;
const withinLimit = createRateLimit(CALLS_PER_HOUR);

export async function POST(request: Request): Promise<Response> {
  const body = await readJson(request, ChatRequest, MAX_BODY_LENGTH);
  if (!body) return Response.json({ message: "That message is too long or couldn't be read." }, { status: 400 });
  if (!withinLimit(visitorOf(request))) {
    return Response.json({ message: "You've sent a lot of messages. Please use the form for now." }, { status: 429 });
  }
  const stream = createUIMessageStream<ChatMessage>({
    execute: async ({ writer }) => {
      const reply = await streamReply(body, configuredProviders(), (event) => writer.write({ ...event, transient: true }), request.signal);
      if (reply) writer.merge(toUIMessageStream({ stream: reply, sendReasoning: false }));
      else writer.write({ type: "data-unavailable", data: {}, transient: true });
    },
    onError: (error) => {
      console.error("Chat reply failed", error);
      return "The reply stopped early. Please try again.";
    },
  });
  return createUIMessageStreamResponse({ stream });
}
