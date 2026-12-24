import type { House, Neighbour, Opening, Room, Vec2, Vec3 } from "@/core/contracts";
import {
  BLANK_WALL_DISTANCE, BOUNDARY_WALL_HEIGHT, MAX_VIEW_DISTANCE, NEIGHBOUR_EYE_HEIGHT, SCREEN_OPEN_ANGLE_DEG, SCREEN_OPEN_DISTANCE,
} from "./constants";

/** An estimated window in a neighbour's wall. */
export interface Viewpoint { neighbourId: string; eye: Vec3; outward: Vec2 }

const EPSILON = 1e-6;
const at = (from: Vec3, to: Vec3, t: number): Vec3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];

const signedArea = (points: Vec2[]) => points.reduce((total, [x, y], i) => {
  const [nextX, nextY] = points[(i + 1) % points.length];
  return total + x * nextY - nextX * y;
}, 0) / 2;

function distanceToPlot([x, y]: Vec2, { width, depth }: House["plot"]): number {
  return Math.hypot(Math.max(-x, 0, x - width), Math.max(-y, 0, y - depth));
}

/** One window in the middle of each wall on each floor, except walls built right against the plot. */
export function viewpointsOf(neighbour: Neighbour, house: House): Viewpoint[] {
  const { footprint, floors, id } = neighbour;
  const turn = Math.sign(signedArea(footprint)) || 1;
  return footprint.flatMap((a, i) => {
    const b = footprint[(i + 1) % footprint.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const middle: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const away = distanceToPlot(middle, house.plot);
    if (length < 1 || away < BLANK_WALL_DISTANCE || away > MAX_VIEW_DISTANCE) return [];
    const outward: Vec2 = [((b[1] - a[1]) / length) * turn, (-(b[0] - a[0]) / length) * turn];
    return Array.from({ length: floors }, (_, floor): Viewpoint => ({
      neighbourId: id, outward, eye: [middle[0], middle[1], floor * house.storeyHeight + NEIGHBOUR_EYE_HEIGHT],
    }));
  });
}

/** Where a sight line crosses the plane of a window, as a share of its length, or null if it misses the glass. */
function crossingOf(window: Opening, house: House, from: Vec3, to: Vec3): number | null {
  const across = window.axis === "x" ? 1 : 0, along = 1 - across;
  const travel = to[across] - from[across];
  if (Math.abs(travel) < EPSILON) return null;
  const t = (window.center[across] - from[across]) / travel;
  if (t <= 0 || t >= 1) return null;
  const point = at(from, to, t);
  const floorHeight = window.floor * house.storeyHeight;
  const inGlass = Math.abs(point[along] - window.center[along]) <= window.width / 2
    && point[2] >= floorHeight + window.sill && point[2] <= floorHeight + window.head;
  return inGlass ? t : null;
}

function screenBlocks(window: Opening, from: Vec3, to: Vec3, t: number): boolean {
  if (window.screen === "none") return false;
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const straight = Math.abs(to[window.axis === "x" ? 1 : 0] - from[window.axis === "x" ? 1 : 0]) / length;
  const angle = (Math.acos(Math.min(1, straight)) * 180) / Math.PI;
  return angle > SCREEN_OPEN_ANGLE_DEG || length * t > SCREEN_OPEN_DISTANCE;
}

/** Shares of the line where it enters and leaves a convex or concave outline, tested edge by edge. */
function crossesOutline(points: Vec2[], from: Vec3, to: Vec3, until: number, height: number): boolean {
  return points.some((a, i) => {
    const b = points[(i + 1) % points.length];
    const dx = to[0] - from[0], dy = to[1] - from[1], ex = b[0] - a[0], ey = b[1] - a[1];
    const cross = dx * ey - dy * ex;
    if (Math.abs(cross) < EPSILON) return false;
    const t = ((a[0] - from[0]) * ey - (a[1] - from[1]) * ex) / cross;
    const u = ((a[0] - from[0]) * dy - (a[1] - from[1]) * dx) / cross;
    return t > EPSILON && t < until - EPSILON && u >= 0 && u <= 1 && at(from, to, t)[2] < height;
  });
}

const outlineOf = ({ x, y, w, d }: Pick<Room, "x" | "y" | "w" | "d">): Vec2[] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
const OPEN_AIR = new Set<Room["type"]>(["porch", "yard", "terrace"]);

export interface Sight { throughGlass: boolean; visible: boolean }

/** Can this neighbour window see this point through this window of ours? */
export function look(house: House, neighbours: Neighbour[], window: Opening, view: Viewpoint, target: Vec3): Sight {
  const { eye, outward } = view;
  const facing = (target[0] - eye[0]) * outward[0] + (target[1] - eye[1]) * outward[1];
  const t = facing > EPSILON ? crossingOf(window, house, eye, target) : null;
  if (t === null) return { throughGlass: false, visible: false };
  const { width, depth } = house.plot;
  const hidden = crossesOutline(outlineOf({ x: 0, y: 0, w: width, d: depth }), eye, target, t, BOUNDARY_WALL_HEIGHT)
    || neighbours.some(({ footprint, floors }) => crossesOutline(footprint, eye, target, t, floors * house.storeyHeight))
    || house.rooms.some((room) => !OPEN_AIR.has(room.type) && !window.between.includes(room.id)
      && crossesOutline(outlineOf(room), eye, target, t, (room.floor + 1) * house.storeyHeight));
  return { throughGlass: !hidden, visible: !hidden && !screenBlocks(window, eye, target, t) };
}
