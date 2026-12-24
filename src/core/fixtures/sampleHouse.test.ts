import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { House, Neighbour } from "@/core/contracts";
import { sampleHouse, sampleHouseUpstairs, sampleNeighbours } from "@/core/fixtures";

const TOLERANCE = 1e-6;

for (const house of [sampleHouse, sampleHouseUpstairs]) {
  describe(house.id, () => {
    it("matches the contract and stays inside the plot", () => {
      House.parse(house);
      for (const room of house.rooms) {
        assert.ok(room.x + room.w <= house.plot.width + TOLERANCE, room.id);
        assert.ok(room.y + room.d <= house.plot.depth + TOLERANCE, room.id);
      }
    });

    it("has no overlapping rooms", () => {
      house.rooms.forEach((a, i) => house.rooms.slice(i + 1).filter((b) => b.floor === a.floor).forEach((b) => {
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y);
        assert.ok(Math.min(overlapX, overlapY) < TOLERANCE, `${a.id} overlaps ${b.id}`);
      }));
    });
  });
}

it("has valid sample neighbours", () => {
  sampleNeighbours.forEach((neighbour) => Neighbour.parse(neighbour));
});
