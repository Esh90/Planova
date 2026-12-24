/** Turns speech into text. Swap the service by writing another Transcriber. */
export interface Transcriber {
  /** Resolves when the microphone is live. Rejects with a VoiceError. */
  start(onWords: (words: string) => void, onEnd: () => void): Promise<void>;
  /** Stops listening and resolves with everything that was said. */
  finish(): Promise<string>;
  /** Stops at once and throws the words away. */
  cancel(): void;
}

export type VoiceProblem = "microphone" | "unsupported" | "service";

export class VoiceError extends Error {
  readonly problem: VoiceProblem;
  constructor(problem: VoiceProblem, cause?: unknown) {
    super(`Voice failed: ${problem}`, { cause });
    this.problem = problem;
  }
}
