import type { House, Opening, PatchError, Room } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, OUTSIDE, near, overlapArea, roomLinks, sharedWall } from "@/core/geometry";
import { MIN_ROOM } from "./constants";

const problem = (code: PatchError["code"], message: string): PatchError => ({ code, message });

export function isTooSmall(room: Room): boolean {
  const min = MIN_ROOM[room.type];
  return Math.min(room.w, room.d) < min.side - GEOMETRY_TOLERANCE || room.w * room.d < min.area - GEOMETRY_TOLERANCE;
}

/** Where an opening sits along a room edge, if it lies on one: the edge's extent along the wall. */
function edgeExtent(room: Room, opening: Opening): [number, number] | null {
  const [cx, cy] = opening.center;
  if (opening.axis === "x" && (near(cy, room.y) || near(cy, room.y + room.d))) return [room.x, room.x + room.w];
  if (opening.axis === "y" && (near(cx, room.x) || near(cx, room.x + room.w))) return [room.y, room.y + room.d];
  return null;
}

/** True when the opening lies on its rooms' shared wall, or on its room's edge for outside openings. */
export function openingFits(house: House, opening: Opening): boolean {
  const rooms = opening.between.map((id) => house.rooms.find((room) => room.id === id));
  const along = opening.axis === "x" ? opening.center[0] : opening.center[1];
  const fits = ([from, to]: [number, number]) =>
    along - opening.width / 2 >= from - GEOMETRY_TOLERANCE && along + opening.width / 2 <= to + GEOMETRY_TOLERANCE;
  const [a, b] = rooms;
  if (a && b) {
    const wall = sharedWall(a, b);
    const across = opening.axis === "x" ? opening.center[1] : opening.center[0];
    return wall !== null && wall.axis === opening.axis && near(wall.at, across) && fits([wall.from, wall.to]);
  }
  const room = a ?? b;
  if (!room || !opening.between.includes(OUTSIDE)) return false;
  const extent = edgeExtent(room, opening);
  return extent !== null && fits(extent);
}

/** The first thing wrong with the plan's shape, or null if every room and opening is sound. */
export function findLayoutProblem(house: House): PatchError | null {
  const { width, depth } = house.plot;
  for (const room of house.rooms) {
    const inside = room.x >= -GEOMETRY_TOLERANCE && room.y >= -GEOMETRY_TOLERANCE
      && room.x + room.w <= width + GEOMETRY_TOLERANCE && room.y + room.d <= depth + GEOMETRY_TOLERANCE;
    if (!inside) return problem("outside-plot", `${room.label} would go past the edge of the plot.`);
    if (isTooSmall(room)) return problem("too-small", `${room.label} would be smaller than we allow for a ${room.label.toLowerCase()}.`);
  }
  for (const [i, a] of house.rooms.entries()) {
    const clash = house.rooms.slice(i + 1).find((b) => b.floor === a.floor && overlapArea(a, b) > GEOMETRY_TOLERANCE ** 2);
    if (clash) return problem("unsupported", `${a.label} would overlap ${clash.label}.`);
  }
  const loose = house.openings.find((opening) => !openingFits(house, opening));
  if (loose) return problem("no-shared-wall", `The ${loose.kind} ${loose.id} would not sit in a wall.`);
  return null;
}

/** Every room you can walk to from the street, through doors, passages and the stair. */
export function reachableRooms(house: House): Set<string> {
  const links = roomLinks(house);
  const seen = new Set([OUTSIDE]);
  const queue = [OUTSIDE];
  while (queue.length > 0) {
    for (const link of links.get(queue.shift()!) ?? []) {
      if (!seen.has(link.to)) {
        seen.add(link.to);
        queue.push(link.to);
      }
    }
  }
  seen.delete(OUTSIDE);
  return seen;
}
