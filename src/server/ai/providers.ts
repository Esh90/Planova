import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import type { streamText } from "ai";

type StreamOptions = Parameters<typeof streamText>[0];

export interface AiProvider {
  id: string;
  model: StreamOptions["model"];
  /** Settings that keep replies fast on this provider. */
  options?: StreamOptions["providerOptions"];
}

type Env = Record<string, string | undefined>;
type ProviderFactory = (env: Env) => AiProvider | null;

const DEFAULT_ORDER = "anthropic,google,groq";
/** Sonnet follows several instructions in one go far better than Haiku; CLAUDE_MODEL can choose another. */
const DEFAULT_CLAUDE_MODEL = "claude-sonnet-5-5";
const DEFAULT_GEMINI_MODEL = "gemini-flash-lite-latest";
const GROQ_MODEL = "openai/gpt-oss-120b";

const FACTORIES: Record<string, ProviderFactory> = {
  anthropic: ({ ANTHROPIC_API_KEY: apiKey, CLAUDE_MODEL }) => apiKey
    ? { id: "anthropic", model: createAnthropic({ apiKey })(CLAUDE_MODEL || DEFAULT_CLAUDE_MODEL), options: { anthropic: { thinking: { type: "disabled" } } } }
    : null,
  google: ({ GOOGLE_GENERATIVE_AI_API_KEY: apiKey, GEMINI_MODEL }) => apiKey
    ? { id: "google", model: createGoogle({ apiKey })(GEMINI_MODEL || DEFAULT_GEMINI_MODEL) }
    : null,
  groq: ({ GROQ_API_KEY: apiKey }) => apiKey
    ? { id: "groq", model: createGroq({ apiKey })(GROQ_MODEL), options: { groq: { reasoningEffort: "low" } } }
    : null,
};

/** Providers with a key, in the order set by AI_PROVIDER_ORDER. */
export function configuredProviders(env: Env = process.env): AiProvider[] {
  return (env.AI_PROVIDER_ORDER || DEFAULT_ORDER).split(",").flatMap((id) => FACTORIES[id.trim()]?.(env) ?? []);
}
