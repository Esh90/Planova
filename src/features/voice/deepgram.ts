import { addMessage, EMPTY, type Transcript, wordsOf } from "./transcript";
import { type Transcriber, VoiceError } from "./transcriber";

const KEY_TERMS = ["floor plan", "guest lounge", "washroom", "porch", "privacy screen", "hatchback", "sedan", "SUV"];
const AUDIO_TYPE = "audio/webm;codecs=opus";
const CHUNK_MS = 250;
const PAUSE_MS = 2000;
const CONNECT_TIMEOUT_MS = 6000;
const FINISH_TIMEOUT_MS = 2500;

function listenUrl(): string {
  const params = new URLSearchParams({
    model: "nova-3", language: "en", smart_format: "true", interim_results: "true", utterance_end_ms: String(PAUSE_MS),
  });
  KEY_TERMS.forEach((term) => params.append("keyterm", term));
  return `wss://api.deepgram.com/v1/listen?${params}`;
}

async function fetchToken(): Promise<string> {
  const response = await fetch("/api/voice/token", { method: "POST", signal: AbortSignal.timeout(CONNECT_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Voice token answered ${response.status}`);
  const { token } = (await response.json()) as { token: string };
  return token;
}

function connect(token: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(listenUrl(), ["bearer", token]);
    const timer = setTimeout(() => { socket.close(); reject(new Error("Voice connection timed out")); }, CONNECT_TIMEOUT_MS);
    socket.onopen = () => { clearTimeout(timer); resolve(socket); };
    socket.onerror = () => { clearTimeout(timer); reject(new Error("Voice connection failed")); };
  });
}

/** Streams the microphone straight from the browser to Deepgram, with a short-lived token from our server. */
export function createDeepgramTranscriber(): Transcriber {
  let transcript: Transcript = EMPTY;
  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let socket: WebSocket | null = null;
  let cancelled = false;

  function release() {
    if (recorder?.state === "recording") recorder.stop();
    stream?.getTracks().forEach((track) => track.stop());
  }

  return {
    async start(onWords, onEnd) {
      if (!navigator.mediaDevices || !("MediaRecorder" in window) || !MediaRecorder.isTypeSupported(AUDIO_TYPE)) throw new VoiceError("unsupported");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch (error) {
        throw new VoiceError("microphone", error);
      }
      try {
        socket = await connect(await fetchToken());
      } catch (error) {
        release();
        throw new VoiceError("service", error);
      }
      if (cancelled) { release(); socket.close(); return; }
      const open = socket;
      open.onmessage = ({ data }) => {
        transcript = addMessage(transcript, String(data));
        onWords(wordsOf(transcript));
        if (transcript.ended) onEnd();
      };
      open.onclose = onEnd;
      recorder = new MediaRecorder(stream, { mimeType: AUDIO_TYPE });
      recorder.ondataavailable = ({ data }) => { if (data.size && open.readyState === WebSocket.OPEN) open.send(data); };
      recorder.start(CHUNK_MS);
    },

    async finish() {
      const open = socket;
      const active = recorder;
      if (active?.state === "recording") {
        await new Promise<void>((resolve) => { active.onstop = () => resolve(); active.stop(); });
      }
      release();
      if (open?.readyState === WebSocket.OPEN) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, FINISH_TIMEOUT_MS);
          open.onclose = () => { clearTimeout(timer); resolve(); };
          open.send(JSON.stringify({ type: "CloseStream" }));
        });
        open.close();
      }
      return wordsOf(transcript);
    },

    cancel() {
      cancelled = true;
      if (socket) socket.onclose = null;
      release();
      socket?.close();
    },
  };
}
