/** Shared, mutable input for walking. Written by keys, mouse, touch and the joystick; read every frame. */
export interface WalkInput {
  /** Joystick direction: x to the right, y forward, each from -1 to 1. */
  stick: [number, number];
  /** Keys currently held, by KeyboardEvent.code. */
  keys: Set<string>;
  /** Look movement in mouse pixels since the last frame. */
  look: [number, number];
}

export const createWalkInput = (): WalkInput => ({ stick: [0, 0], keys: new Set(), look: [0, 0] });

const FORWARD = ["KeyW", "ArrowUp"];
const BACK = ["KeyS", "ArrowDown"];
const LEFT = ["KeyA", "ArrowLeft"];
const RIGHT = ["KeyD", "ArrowRight"];
const RUN = ["ShiftLeft", "ShiftRight"];

export const WALK_KEYS = new Set([...FORWARD, ...BACK, ...LEFT, ...RIGHT, ...RUN]);

/** Movement wanted this frame, combining keys and joystick, with length at most 1. */
export function wantedMove(input: WalkInput): { right: number; forward: number; running: boolean } {
  const held = (codes: string[]) => (codes.some((code) => input.keys.has(code)) ? 1 : 0);
  let right = held(RIGHT) - held(LEFT) + input.stick[0];
  let forward = held(FORWARD) - held(BACK) + input.stick[1];
  const length = Math.hypot(right, forward);
  if (length > 1) [right, forward] = [right / length, forward / length];
  return { right, forward, running: held(RUN) === 1 };
}
