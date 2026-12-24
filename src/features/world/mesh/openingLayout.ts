import type { House, Opening } from "@/core/contracts";
import { BOUNDARY_WALL_HEIGHT, OUTSIDE, alongWall, acrossWall, gateOpening, planToWorld, rectCenter } from "@/core/geometry";
import { DOOR_LEAF_THICKNESS, GATE_PILLAR } from "../constants";

type V3 = [number, number, number];

export const GATE_PILLAR_HEIGHT = BOUNDARY_WALL_HEIGHT + 0.2;

/** A window or door frame, centred in its wall. Local x runs along the wall, local z across it. */
export interface FramePlacement {
  id: string;
  position: V3;
  rotationY: number;
  width: number;
  height: number;
  /** +1 or -1: which local z direction faces outside, or the room the door does not serve. */
  outward: 1 | -1;
  screen: Opening["screen"];
}

/**
 * A door leaf turning on its hinge. At angle a it turns `closedYaw + spin * a`, swinging into the room
 * it serves; `center` and `level` say where the doorway is, in plan metres, for opening on approach.
 */
export interface LeafPlacement {
  id: string; hinge: V3; closedYaw: number; spin: 1 | -1; size: V3; center: [number, number]; level: number;
}

/** Rotation that turns local +x into the given plan direction. */
const yawOf = (dx: number, dy: number) => Math.atan2(dy, dx);

/** Plan direction across the wall towards the given room, as +1 or -1 along the across axis. */
function sideTowards(house: House, opening: Opening, roomId: string): 1 | -1 {
  const room = house.rooms.find((r) => r.id === roomId);
  if (!room) return 1;
  const [cx, cy] = rectCenter(room);
  return (opening.axis === "x" ? cy : cx) >= acrossWall(opening) ? 1 : -1;
}

function frameOf(house: House, opening: Opening): FramePlacement {
  const base = opening.floor * house.storeyHeight;
  const roomId = opening.between[0] === OUTSIDE ? opening.between[1] : opening.between[0];
  const inward = sideTowards(house, opening, opening.kind === "door" ? opening.between[1] : roomId);
  // Local z is world z for walls along x (plan -y), and plan +x for walls along y.
  const outward = (opening.axis === "x" ? inward : -inward) as 1 | -1;
  return {
    id: opening.id,
    position: planToWorld([opening.center[0], opening.center[1], base + (opening.sill + opening.head) / 2]),
    rotationY: opening.axis === "x" ? 0 : Math.PI / 2,
    width: opening.width,
    height: opening.head - opening.sill,
    outward,
    screen: opening.screen,
  };
}

export const windowFrames = (house: House) => house.openings.filter((o) => o.kind === "window").map((o) => frameOf(house, o));
export const doorFrames = (house: House) => house.openings.filter((o) => o.kind === "door").map((o) => frameOf(house, o));

/** Door leaves hinged at their low end, turning into the room they serve. */
export function doorLeaves(house: House): LeafPlacement[] {
  return house.openings.filter((o) => o.kind === "door").map((door) => {
    const side = sideTowards(house, door, door.between[1]);
    const start = alongWall(door) - door.width / 2;
    const hinge: [number, number] = door.axis === "x" ? [start, door.center[1]] : [door.center[0], start];
    const base = door.floor * house.storeyHeight;
    // Closed, a leaf lies along the wall; yawOf turns local +x onto the plan direction it points.
    const closedYaw = door.axis === "x" ? yawOf(1, 0) : yawOf(0, 1);
    return {
      id: door.id,
      hinge: planToWorld([hinge[0], hinge[1], base]),
      closedYaw,
      spin: (door.axis === "x" ? side : -side) as 1 | -1,
      size: [door.width - DOOR_LEAF_THICKNESS, door.head - 0.01, DOOR_LEAF_THICKNESS],
      center: [door.center[0], door.center[1]],
      level: base,
    };
  });
}

/** Two pillars either side of the street gate. */
export function gatePillars(house: House): V3[] {
  const gate = gateOpening(house);
  if (!gate) return [];
  const half = gate.width / 2 + GATE_PILLAR / 2;
  return [-half, half].map((offset) => planToWorld([gate.center[0] + offset, gate.center[1], GATE_PILLAR_HEIGHT / 2]));
}
