import type { House, Opening } from "@/core/contracts";
import { OUTSIDE, near, sharedWall } from "@/core/geometry";
import { openingFits } from "../validate";

/** Re-centres an opening that no longer fits after its rooms changed size. Null if it can't fit at all. */
function refit(house: House, opening: Opening): Opening | null {
  const [a, b] = opening.between.map((id) => house.rooms.find((room) => room.id === id));
  let candidate: Opening | null = null;
  if (a && b) {
    const wall = sharedWall(a, b);
    if (wall && wall.axis === opening.axis) {
      const mid = (wall.from + wall.to) / 2;
      candidate = { ...opening, center: wall.axis === "x" ? [mid, wall.at] : [wall.at, mid] };
    }
  } else {
    const room = a ?? b;
    if (room && opening.between.includes(OUTSIDE)) {
      const line = opening.axis === "x" ? opening.center[1] : opening.center[0];
      const onEdge = opening.axis === "x" ? near(line, room.y) || near(line, room.y + room.d) : near(line, room.x) || near(line, room.x + room.w);
      if (onEdge) {
        const mid = opening.axis === "x" ? room.x + room.w / 2 : room.y + room.d / 2;
        candidate = { ...opening, center: opening.axis === "x" ? [mid, line] : [line, mid] };
      }
    }
  }
  return candidate && openingFits(house, candidate) ? candidate : null;
}

/** Moves openings that no longer fit their walls back onto them. Returns the id of one that can't move. */
export function refitOpenings(house: House): { house: House } | { stuck: Opening } {
  const openings: Opening[] = [];
  for (const opening of house.openings) {
    if (openingFits(house, opening)) {
      openings.push(opening);
      continue;
    }
    const moved = refit(house, opening);
    if (!moved) return { stuck: opening };
    openings.push(moved);
  }
  return { house: { ...house, openings } };
}
