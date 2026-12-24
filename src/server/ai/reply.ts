import { isStepCount, type ModelMessage, type StopCondition, streamText, type TextStreamPart, type ToolSet } from "ai";
import { buildInstructions } from "./prompt";
import type { ChatEvent, ChatRequest } from "./protocol";
import type { AiProvider } from "./providers";
import { createTools, needsAnswer, testsFor } from "./tools";

const FIRST_WORDS_TIMEOUT_MS = 4000;
const TOTAL_TIMEOUT_MS = 30_000;
const MAX_STEPS = 4;
const MAX_OUTPUT_TOKENS = 700;
const RECENT_MESSAGES = 24;

type Part = TextStreamPart<ToolSet>;
const CONTENT_PARTS = new Set<Part["type"]>(["text-delta", "reasoning-delta", "tool-input-start", "tool-call"]);
const FAILURE_PARTS = new Set<Part["type"]>(["error", "abort", "finish"]);

/** The question is usually asked beside updateBrief. Then the reply is complete and needs no second call. */
const alreadyAnswered: StopCondition<ToolSet> = ({ steps }) => {
  const last = steps.at(-1);
  if (!last?.text.trim() || last.toolCalls.some((call) => needsAnswer(call.toolName))) return false;
  const savedOnly = last.toolCalls.every((call) => call.toolName === "updateBrief");
  return !savedOnly || last.text.includes("?");
};

/** Only the message: the full error object holds request details that don't belong in logs. */
const logFailure = (provider: AiProvider, error: unknown) =>
  console.warn(`AI provider ${provider.id} failed: ${error instanceof Error ? error.message : String(error)}`);

const toModelMessages = (messages: ChatRequest["messages"]): ModelMessage[] => {
  const recent = messages.filter(({ text }) => text.trim()).slice(-RECENT_MESSAGES).map(({ role, text }) => ({ role, content: text }));
  const firstUser = recent.findIndex(({ role }) => role === "user");
  return recent.slice(firstUser);
};

/** Resolves once real content arrives, or with null if the provider fails before that. */
async function waitForContent(stream: ReadableStream<Part>, onFailure: (error: unknown) => void): Promise<ReadableStream<Part> | null> {
  const reader = stream.getReader();
  const seen: Part[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done || FAILURE_PARTS.has(value.type)) {
      onFailure(value?.type === "error" ? value.error : `stopped before answering (${value?.type ?? "empty"})`);
      await reader.cancel();
      return null;
    }
    seen.push(value);
    if (CONTENT_PARTS.has(value.type)) break;
  }
  return new ReadableStream<Part>({
    start: (controller) => seen.forEach((part) => controller.enqueue(part)),
    pull: async (controller) => {
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
}

/** Tries each provider in turn. Returns null when none of them answers. */
export async function streamReply(
  request: ChatRequest, providers: AiProvider[], emit: (event: ChatEvent) => void, abortSignal?: AbortSignal,
): Promise<ReadableStream<Part> | null> {
  const { brief, house, neighbours } = request;
  const instructions = buildInstructions({ brief, house, tests: testsFor(house, brief, neighbours) });
  for (const provider of providers) {
    if (abortSignal?.aborted) return null;
    try {
      const result = streamText({
        model: provider.model,
        providerOptions: provider.options,
        instructions,
        messages: toModelMessages(request.messages),
        tools: createTools({ brief, house, neighbours, emit }) as ToolSet,
        stopWhen: [isStepCount(MAX_STEPS), alreadyAnswered],
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        maxRetries: 0,
        timeout: { firstChunkMs: FIRST_WORDS_TIMEOUT_MS, totalMs: TOTAL_TIMEOUT_MS },
        abortSignal,
        onError: () => undefined, // Logged once in waitForContent, or shown by the chat if it happens mid-reply.
      });
      const stream = await waitForContent(result.stream, (error) => logFailure(provider, error));
      if (stream) return stream;
    } catch (error) {
      logFailure(provider, error);
    }
  }
  return null;
}
