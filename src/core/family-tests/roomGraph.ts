import type { House, Opening, Room, Vec2, Vec3 } from "@/core/contracts";
import { PATH_HEIGHT } from "./constants";

export interface Route { rooms: Room[]; path: Vec3[]; length: number }

interface Link { to: Room; opening: Opening | null }

const centreOf = (room: Room): Vec2 => [room.x + room.w / 2, room.y + room.d / 2];
const distance = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const overlaps = (a: Room, b: Room) =>
  Math.min(a.x + a.w, b.x + b.w) > Math.max(a.x, b.x) && Math.min(a.y + a.d, b.y + b.d) > Math.max(a.y, b.y);

function linksFrom(house: House, room: Room): Link[] {
  const doors = house.openings.filter(({ kind, between }) => kind !== "window" && between.includes(room.id));
  const throughDoors = doors.flatMap((opening): Link[] => {
    const to = house.rooms.find(({ id }) => id !== room.id && opening.between.includes(id));
    return to ? [{ to, opening }] : [];
  });
  const stairs = room.type !== "stairs" ? [] : house.rooms
    .filter((other) => other.type === "stairs" && Math.abs(other.floor - room.floor) === 1 && overlaps(room, other))
    .map((to): Link => ({ to, opening: null }));
  return [...throughDoors, ...stairs];
}

interface Visit { room: Room; at: Vec2; length: number; rooms: Room[]; points: { at: Vec2; floor: number }[] }

/**
 * Shortest walk from one room to the nearest room that matches, moving door to door.
 * Rooms are rectangles, so a straight line between two of their doors never crosses a wall.
 */
export function shortestRoute(house: House, from: Room, isGoal: (room: Room) => boolean, mayEnter: (room: Room) => boolean): Route | null {
  const start = centreOf(from);
  const queue: Visit[] = [{ room: from, at: start, length: 0, rooms: [from], points: [{ at: start, floor: from.floor }] }];
  const done = new Set<string>();
  while (queue.length) {
    queue.sort((a, b) => a.length - b.length);
    const visit = queue.shift();
    if (!visit) break;
    const arrivedBy = `${visit.room.id}@${visit.at}`;
    if (done.has(arrivedBy)) continue;
    done.add(arrivedBy);
    if (isGoal(visit.room)) return finish(house, visit);
    for (const { to, opening } of linksFrom(house, visit.room)) {
      if (visit.rooms.includes(to) || !mayEnter(to)) continue;
      const at = opening ? opening.center : centreOf(to);
      queue.push({
        room: to, at, length: visit.length + distance(visit.at, at), rooms: [...visit.rooms, to],
        points: [...visit.points, { at, floor: to.floor }],
      });
    }
  }
  return null;
}

function finish(house: House, { room, at, length, rooms, points }: Visit): Route {
  const end = centreOf(room);
  const path = [...points, { at: end, floor: room.floor }].map((point): Vec3 =>
    [point.at[0], point.at[1], point.floor * house.storeyHeight + PATH_HEIGHT]);
  return { rooms, path, length: length + distance(at, end) };
}
