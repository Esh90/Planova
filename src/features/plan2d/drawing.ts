import type { House, Opening, Room, Vec2, Vec3 } from "@/core/contracts";

/** Pure helpers that turn plan metres into SVG coordinates. SVG y grows downwards, so the road is at the bottom. */
export type FlipY = (y: number) => number;
export const flipFor = (depth: number): FlipY => (y) => depth - y;

const OUTDOOR = new Set<Room["type"]>(["porch", "yard", "terrace"]);
export const isOutdoor = (room: Room): boolean => OUTDOOR.has(room.type);

export const floorsOf = (house: House): number[] => [...new Set(house.rooms.map(({ floor }) => floor))].sort();

const EDGE_TOLERANCE = 0.02;

/** Line from one side of an opening to the other. */
export function openingEnds({ center: [x, y], width, axis }: Opening): [Vec2, Vec2] {
  const half = width / 2;
  return axis === "x" ? [[x - half, y], [x + half, y]] : [[x, y - half], [x, y + half]];
}

/** A door leaf standing open into the room it serves, with the quarter circle it sweeps. */
export function doorSwing(door: Opening, served: Room | undefined, flip: FlipY): string {
  const [[hx, hy], [ex, ey]] = openingEnds(door);
  const middle: Vec2 = served ? [served.x + served.w / 2, served.y + served.d / 2] : [hx, hy];
  const inward = door.axis === "x" ? Math.sign(middle[1] - hy) || 1 : Math.sign(middle[0] - hx) || 1;
  const tip: Vec2 = door.axis === "x" ? [hx, hy + inward * door.width] : [hx + inward * door.width, hy];
  const cross = (tip[0] - hx) * (ey - hy) - (tip[1] - hy) * (ex - hx);
  return `M ${hx} ${flip(hy)} L ${tip[0]} ${flip(tip[1])} A ${door.width} ${door.width} 0 0 ${cross > 0 ? 0 : 1} ${ex} ${flip(ey)}`;
}

export const toPoints = (path: (Vec2 | Vec3)[], flip: FlipY): string => path.map(([x, y]) => `${x},${flip(y)}`).join(" ");

/** True when some wall of the room faces open air: outside the house, or a yard or terrace. */
export function hasOutsideWall(room: Room, house: House): boolean {
  const inside = house.rooms.filter((other) => other.floor === room.floor && other.id !== room.id && !isOutdoor(other));
  const covered = (edge: [number, number], spans: [number, number][]) => {
    let reach = edge[0];
    for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) if (from <= reach + EDGE_TOLERANCE) reach = Math.max(reach, to);
    return reach >= edge[1] - EDGE_TOLERANCE;
  };
  const near = (a: number, b: number) => Math.abs(a - b) < EDGE_TOLERANCE;
  const acrossX: [number, number] = [room.x, room.x + room.w], acrossY: [number, number] = [room.y, room.y + room.d];
  const spanX = (rooms: Room[]) => rooms.map(({ x, w }): [number, number] => [x, x + w]);
  const spanY = (rooms: Room[]) => rooms.map(({ y, d }): [number, number] => [y, y + d]);
  const atSide = (position: number) => near(position, 0) || near(position, house.plot.width);
  const front = !covered(acrossX, spanX(inside.filter((o) => near(o.y + o.d, room.y))));
  const back = !covered(acrossX, spanX(inside.filter((o) => near(o.y, room.y + room.d))));
  // A wall on the side boundary can't have a window, because the neighbour builds against it.
  const left = !atSide(room.x) && !covered(acrossY, spanY(inside.filter((o) => near(o.x + o.w, room.x))));
  const right = !atSide(room.x + room.w) && !covered(acrossY, spanY(inside.filter((o) => near(o.x, room.x + room.w))));
  return front || back || left || right;
}

export function planNotes(house: House): string[] {
  return house.rooms
    .filter((room) => room.type === "washroom" && !hasOutsideWall(room, house))
    .map((room) => `${room.label} has no outside wall, so it needs a ventilation duct.`);
}
