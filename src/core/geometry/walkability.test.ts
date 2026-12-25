import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sampleHouse, sampleHouseUpstairs, sampleNeighbours } from "@/core/fixtures";
import { OUTSIDE, buildColliders, isWalkableRoom, rectCenter, resolveMove, routeWaypoints, simulateWalk } from "@/core/geometry";

const ARRIVED = 0.15;

for (const house of [sampleHouse, sampleHouseUpstairs]) {
  describe(`walking ${house.id}`, () => {
    // The sample's 0.5 m back yard is a light-and-air gap too narrow to stand in, so it has no way in.
    for (const room of house.rooms.filter(isWalkableRoom)) {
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

it("treats the sample's narrow back yard as a light gap, not a room", () => {
  const yard = sampleHouse.rooms.find((r) => r.id === "yard");
  assert.ok(yard && !isWalkableRoom(yard));
});

it("stops a walker at a wall", () => {
  const colliders = buildColliders(sampleHouse);
  const [, y] = resolveMove(colliders, [1.75, 3.9], 0);
  assert.ok(Math.abs(y - 3.9) > 0.3);
});
