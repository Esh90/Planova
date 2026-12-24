import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

/** Photos render at this multiple of the screen's resolution, up to a ceiling the GPU can manage. */
const PHOTO_SCALE = 2;
const MAX_DPR = 3;
/** Frames to wait at the new resolution so ambient occlusion and shadows settle before the shot. */
const SETTLE_FRAMES = 4;

/**
 * Takes a high-resolution photo of the view each time `request` goes up: renders a few frames at
 * twice the resolution, reads the canvas right after the final image is drawn, then restores it.
 */
export function PhotoCapture({ request, onPhoto }: { request: number; onPhoto: (blob: Blob) => void }) {
  const get = useThree((state) => state.get);
  const handled = useRef(request);
  const shot = useRef<{ frames: number; dpr: number } | null>(null);
  const photoRef = useRef(onPhoto);
  useEffect(() => { photoRef.current = onPhoto; }, [onPhoto]);

  useEffect(() => {
    if (request === handled.current) return;
    handled.current = request;
    const { viewport, setDpr } = get();
    shot.current = { frames: 0, dpr: viewport.dpr };
    setDpr(Math.min(MAX_DPR, viewport.dpr * PHOTO_SCALE));
  }, [request, get]);

  // After the effects pass has drawn the frame, while the canvas still holds it.
  useFrame(({ gl, setDpr }) => {
    const state = shot.current;
    if (!state || ++state.frames < SETTLE_FRAMES) return;
    shot.current = null;
    gl.domElement.toBlob((blob) => {
      if (blob) photoRef.current(blob);
    }, "image/png");
    setDpr(state.dpr);
  }, 2);
  return null;
}
