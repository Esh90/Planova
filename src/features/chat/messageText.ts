import type { ChatMessage } from "@/server/ai/protocol";

/** The assistant may work in several steps. Only its latest wording is meant for the user. */
export function messageText({ parts }: Pick<ChatMessage, "parts">): string {
  const steps: string[] = [""];
  for (const part of parts) {
    if (part.type === "step-start") steps.push("");
    else if (part.type === "text") steps[steps.length - 1] += part.text;
  }
  return steps.filter((text) => text.trim()).at(-1)?.trim() ?? "";
}
