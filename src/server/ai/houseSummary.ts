import type { House } from "@/core/contracts";

const round = (metres: number) => Math.round(metres * 10) / 10;

/**
 * Room and opening ids with rounded positions and sizes: enough to choose an edit, without the full
 * geometry. x runs from the left edge of the plot, y from the road at the front towards the back.
 */
export function summariseHouse(house: House) {
  return {
    plot: { width: round(house.plot.width), depth: round(house.plot.depth) },
    rooms: house.rooms.map(({ id, type, label, floor, x, y, w, d }) => ({ id, type, label, floor, x: round(x), y: round(y), width: round(w), depth: round(d) })),
    openings: house.openings.map(({ id, kind, between, floor, screen }) => ({
      id, kind, between, floor, ...(screen === "none" ? {} : { screen }),
    })),
    finishes: house.finishes,
  };
}
