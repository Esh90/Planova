"use client";

import { useEffect, useRef, useState } from "react";
import { createDeepgramTranscriber } from "./deepgram";
import { type Transcriber, VoiceError, type VoiceProblem } from "./transcriber";

type Status = "idle" | "connecting" | "listening" | "finishing";

const PROBLEMS: Record<VoiceProblem, string> = {
  microphone: "We can't use your microphone. Allow it in your browser, or keep typing.",
  unsupported: "This browser can't record voice for Planova. You can keep typing.",
  service: "Voice isn't available right now. You can keep typing.",
};
const NOTHING_HEARD = "We didn't hear anything. Please try again, or keep typing.";

/** One spoken message at a time. It is sent after a pause, or when the user presses stop. */
export function useDictation(onSpoken: (text: string) => void, create: () => Transcriber = createDeepgramTranscriber) {
  const [status, setStatus] = useState<Status>("idle");
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const active = useRef<Transcriber | null>(null);

  useEffect(() => () => active.current?.cancel(), []);

  async function finish(transcriber: Transcriber) {
    if (active.current !== transcriber) return;
    active.current = null;
    setStatus("finishing");
    const spoken = (await transcriber.finish()).trim();
    setStatus("idle");
    setWords("");
    if (spoken) onSpoken(spoken);
    else setProblem(NOTHING_HEARD);
  }

  async function start() {
    if (active.current) return;
    const transcriber = create();
    active.current = transcriber;
    setProblem(null);
    setWords("");
    setStatus("connecting");
    try {
      await transcriber.start(setWords, () => void finish(transcriber));
      if (active.current === transcriber) setStatus("listening");
    } catch (error) {
      console.warn("Voice could not start", error);
      active.current = null;
      setStatus("idle");
      setProblem(PROBLEMS[error instanceof VoiceError ? error.problem : "service"]);
    }
  }

  return { status, words, problem, start: () => void start(), stop: () => { if (active.current) void finish(active.current); } };
}
