/** Formats to try, best first: WebM with VP9 plays almost everywhere and keeps fine detail. */
const FORMATS = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"];
/** Frames per second captured from the canvas, and the bit rate: sharp enough for walls and text. */
const FPS = 30;
const BITS_PER_SECOND = 8_000_000;

export interface Recording { stop: () => Promise<Blob>; extension: string }

/** Starts recording what the canvas shows, or returns null if this browser cannot record it. */
export function startRecording(canvas: HTMLCanvasElement): Recording | null {
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") return null;
  const mimeType = FORMATS.find((format) => MediaRecorder.isTypeSupported(format));
  if (!mimeType) return null;
  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: BITS_PER_SECOND });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
  recorder.start();
  return {
    extension: mimeType.startsWith("video/mp4") ? "mp4" : "webm",
    stop: () => new Promise((resolve) => {
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        resolve(new Blob(chunks, { type: mimeType }));
      };
      recorder.stop();
    }),
  };
}
