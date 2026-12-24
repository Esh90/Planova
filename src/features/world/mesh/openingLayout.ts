import type { House, Opening } from "@/core/contracts";
import { BOUNDARY_WALL_HEIGHT, OUTSIDE, alongWall, acrossWall, gateOpening, planToWorld, rectCenter } from "@/core/geometry";
import { DOOR_LEAF_THICKNESS, DOOR_OPEN_ANGLE, GATE_PILLAR } from "../constants";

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

export interface LeafPlacement { id: string; position: V3; rotationY: number; size: V3 }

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

/** Door leaves stand open into the room they serve, hinged at their low end. */
export function doorLeaves(house: House): LeafPlacement[] {
  return house.openings.filter((o) => o.kind === "door").map((door) => {
    const side = sideTowards(house, door, door.between[1]);
    const along: [number, number] = door.axis === "x" ? [1, 0] : [0, 1];
    const across: [number, number] = door.axis === "x" ? [0, side] : [side, 0];
    const start = alongWall(door) - door.width / 2;
    const hinge: [number, number] = door.axis === "x" ? [start, door.center[1]] : [door.center[0], start];
    const dir: [number, number] = [
      Math.cos(DOOR_OPEN_ANGLE) * along[0] + Math.sin(DOOR_OPEN_ANGLE) * across[0],
      Math.cos(DOOR_OPEN_ANGLE) * along[1] + Math.sin(DOOR_OPEN_ANGLE) * across[1],
    ];
    const length = door.width - DOOR_LEAF_THICKNESS;
    const height = door.head - 0.01;
    const base = door.floor * house.storeyHeight;
    return {
      id: door.id,
      position: planToWorld([hinge[0] + (dir[0] * length) / 2, hinge[1] + (dir[1] * length) / 2, base + height / 2]),
      rotationY: yawOf(dir[0], dir[1]),
      size: [length, height, DOOR_LEAF_THICKNESS],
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
