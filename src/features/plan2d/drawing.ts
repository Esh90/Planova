import type { House, Room, Vec2, Vec3 } from "@/core/contracts";

/** Pure helpers that turn plan metres into SVG coordinates. SVG y grows downwards, so the road is at the bottom. */
export type FlipY = (y: number) => number;
export const flipFor = (depth: number): FlipY => (y) => depth - y;

const OUTDOOR = new Set<Room["type"]>(["porch", "yard", "terrace"]);
export const isOutdoor = (room: Room): boolean => OUTDOOR.has(room.type);

export const floorsOf = (house: House): number[] => [...new Set(house.rooms.map(({ floor }) => floor))].sort();

const EDGE_TOLERANCE = 0.02;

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
  // Rooms with the same name, such as several attached washrooms, share one note that counts them.
  const labels = house.rooms.filter((room) => room.type === "washroom" && !hasOutsideWall(room, house)).map((room) => room.label);
  return [...new Set(labels)].map((label) => {
    const count = labels.filter((other) => other === label).length;
    return count > 1
      ? `${count} rooms called "${label}" have no outside wall, so each needs a ventilation duct.`
      : `${label} has no outside wall, so it needs a ventilation duct.`;
  });
}
