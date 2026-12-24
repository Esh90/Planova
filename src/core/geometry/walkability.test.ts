import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sampleHouse, sampleHouseUpstairs, sampleNeighbours } from "@/core/fixtures";
import { OUTSIDE, buildColliders, rectCenter, resolveMove, routeWaypoints, simulateWalk } from "@/core/geometry";

const ARRIVED = 0.15;

for (const house of [sampleHouse, sampleHouseUpstairs]) {
  describe(`walking ${house.id}`, () => {
    // The sample's back yard is a 0.5 m strip with no door, so nobody can walk there.
    for (const room of house.rooms.filter((r) => r.type !== "yard")) {
      it(`reaches ${room.id} from the street gate`, () => {
        const points = routeWaypoints(house, OUTSIDE, room.id);
        assert.ok(points, "no route");
        const [x, y, feet] = simulateWalk(house, points, sampleNeighbours);
        const [cx, cy] = rectCenter(room);
        assert.ok(Math.hypot(x - cx, y - cy) < ARRIVED, `stopped at ${x.toFixed(2)}, ${y.toFixed(2)}`);
        assert.ok(Math.abs(feet - room.floor * house.storeyHeight) < 0.01, "wrong floor");
      });
    }
  });
}

it("stops a walker at a wall", () => {
  const colliders = buildColliders(sampleHouse);
  const [, y] = resolveMove(colliders, [1.75, 3.9], 0);
  assert.ok(Math.abs(y - 3.9) > 0.3);
});
