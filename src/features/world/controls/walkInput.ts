/** Shared, mutable input for walking. Written by keys, mouse, touch and the on-screen controls; read every frame. */
export interface WalkInput {
  /** Joystick direction: x to the right, y forward, each from -1 to 1. */
  stick: [number, number];
  /** Keys currently held, by KeyboardEvent.code. */
  keys: Set<string>;
  /** Drag movement in screen pixels since the last frame. */
  look: [number, number];
  /** On-screen turn button held: +1 turns left, -1 turns right. */
  turnHeld: number;
  /** A one-off turn still to make, in radians, such as "turn around". Positive turns left. */
  pendingTurn: number;
  /** On-screen look button held: +1 tilts the view up, -1 down. */
  tiltHeld: number;
  /** A one-off tilt still to make, in radians. Positive looks up. */
  pendingTilt: number;
  /** Set to bring the view back to straight ahead. */
  levelRequested: boolean;
}

export const createWalkInput = (): WalkInput => ({
  stick: [0, 0], keys: new Set(), look: [0, 0], turnHeld: 0, pendingTurn: 0, tiltHeld: 0, pendingTilt: 0, levelRequested: false,
});

const FORWARD = ["KeyW", "ArrowUp"];
const BACK = ["KeyS", "ArrowDown"];
const STEP_LEFT = ["KeyA"];
const STEP_RIGHT = ["KeyD"];
const TURN_LEFT = ["ArrowLeft", "KeyQ"];
const TURN_RIGHT = ["ArrowRight", "KeyE"];
const RUN = ["ShiftLeft", "ShiftRight"];
const LOOK_UP = ["KeyR", "PageUp"];
const LOOK_DOWN = ["KeyF", "PageDown"];

export const WALK_KEYS = new Set([...FORWARD, ...BACK, ...STEP_LEFT, ...STEP_RIGHT, ...TURN_LEFT, ...TURN_RIGHT, ...RUN, ...LOOK_UP, ...LOOK_DOWN]);

/** Movement, turning and tilting wanted this frame, from keys, joystick and buttons. Movement length is at most 1. */
export function wantedMove(input: WalkInput): { right: number; forward: number; turn: number; tilt: number; running: boolean } {
  const held = (codes: string[]) => (codes.some((code) => input.keys.has(code)) ? 1 : 0);
  let right = held(STEP_RIGHT) - held(STEP_LEFT) + input.stick[0];
  let forward = held(FORWARD) - held(BACK) + input.stick[1];
  const length = Math.hypot(right, forward);
  if (length > 1) [right, forward] = [right / length, forward / length];
  const turn = Math.max(-1, Math.min(1, held(TURN_LEFT) - held(TURN_RIGHT) + input.turnHeld));
  const tilt = Math.max(-1, Math.min(1, held(LOOK_UP) - held(LOOK_DOWN) + input.tiltHeld));
  return { right, forward, turn, tilt, running: held(RUN) === 1 };
}
