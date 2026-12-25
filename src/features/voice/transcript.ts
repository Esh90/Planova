import { z } from "zod";

const Message = z.discriminatedUnion("type", [
  z.object({ type: z.literal("Results"), is_final: z.boolean(), channel: z.object({ alternatives: z.array(z.object({ transcript: z.string() })).min(1) }) }),
  z.object({ type: z.literal("UtteranceEnd"), last_word_end: z.number() }),
]);

export interface Transcript { settled: string; live: string; ended: boolean }
export const EMPTY: Transcript = { settled: "", live: "", ended: false };

const join = (...parts: string[]) => parts.filter(Boolean).join(" ");
export const wordsOf = ({ settled, live }: Transcript): string => join(settled, live);

/** Adds one Deepgram message. Live words may still change; settled words don't. */
export function addMessage(transcript: Transcript, data: string): Transcript {
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    return transcript; // Not a text result: nothing to add.
  }
  const message = Message.safeParse(json);
  if (!message.success) return transcript; // Other message types, such as metadata.
  if (message.data.type === "UtteranceEnd") {
    // -1 repeats a pause that was already reported.
    return { ...transcript, ended: message.data.last_word_end !== -1 && wordsOf(transcript) !== "" };
  }
  const words = message.data.channel.alternatives[0].transcript.trim();
  return message.data.is_final
    ? { ...transcript, settled: join(transcript.settled, words), live: "" }
    : { ...transcript, live: words };
}
