import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";

/** Frames shorter than this, in seconds, count as smooth: about 20 a second or better. */
const SMOOTH_FRAME = 0.05;
/** This many smooth frames in a row means the graphics card has prepared everything. */
const SMOOTH_RUN = 4;
/** Never wait longer than this, in milliseconds, even on a slow device. */
const LONGEST_WAIT_MS = 4000;

/**
 * The first frames of a new scene are slow while the graphics card prepares every material and effect.
 * This says when frames have become smooth, so the opening can start then rather than stutter.
 */
export function Warmup({ onReady }: { onReady: () => void }) {
  const run = useRef(0);
  const done = useRef(false);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; }, [onReady]);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    ready.current();
  };
  useEffect(() => {
    const timer = setTimeout(finish, LONGEST_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  useFrame((_, delta) => {
    run.current = delta < SMOOTH_FRAME ? run.current + 1 : 0;
    if (run.current >= SMOOTH_RUN) finish();
  });
  return null;
}
