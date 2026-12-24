import { useCallback, useRef, useState } from "react";
import { saveBlob } from "./download";
import { type Recording, startRecording } from "./recorder";

export interface Capture {
  /** "tour" while the camera flies round for a video, "live" while recording what you do, or null. */
  recording: "tour" | "live" | null;
  /** True after a recording could not start in this browser. */
  failed: boolean;
  start: (kind: "tour" | "live") => void;
  /** Ends the recording and saves the video. */
  stop: () => void;
  /** Goes up by one for each photo asked for. */
  photoRequest: number;
  takePhoto: () => void;
  /** Saves a finished photo. */
  onPhoto: (blob: Blob) => void;
}

/** Recording videos of the world and taking high-resolution photos of it. */
export function useCapture(getCanvas: () => HTMLCanvasElement | null): Capture {
  const [recording, setRecording] = useState<Capture["recording"]>(null);
  const [failed, setFailed] = useState(false);
  const [photoRequest, setPhotoRequest] = useState(0);
  const recorderRef = useRef<Recording | null>(null);

  const start = useCallback((kind: "tour" | "live") => {
    const canvas = getCanvas();
    const handle = canvas ? startRecording(canvas) : null;
    setFailed(!handle);
    if (!handle) return;
    recorderRef.current = handle;
    setRecording(kind);
  }, [getCanvas]);
  const stop = useCallback(() => {
    const handle = recorderRef.current;
    recorderRef.current = null;
    setRecording(null);
    handle?.stop().then((blob) => saveBlob(blob, `planova-tour.${handle.extension}`));
  }, []);
  const takePhoto = useCallback(() => setPhotoRequest((n) => n + 1), []);
  const onPhoto = useCallback((blob: Blob) => saveBlob(blob, "planova-home.png"), []);
  return { recording, failed, start, stop, photoRequest, takePhoto, onPhoto };
}
