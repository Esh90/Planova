import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { House, Vec3 } from "@/core/contracts";
import { sampleHouse, sampleHouseUpstairs, sampleNeighbours } from "@/core/fixtures";
import { OUTSIDE, buildColliders, floorHeightAt, rectCenter, resolveMove, routeWaypoints } from "@/core/geometry";

const STEP = 0.05;
const MAX_STEPS = 4000;
const ARRIVED = 0.15;

/** Walks the route with collisions on, as the first-person camera does, and returns where it ends. */
function walk(house: House, points: Vec3[]): { x: number; y: number; feet: number } {
  const colliders = buildColliders(house, sampleNeighbours);
  let [x, y, feet] = points[0];
  for (const [tx, ty] of points.slice(1)) {
    for (let i = 0; i < MAX_STEPS && Math.hypot(tx - x, ty - y) > STEP; i++) {
      const length = Math.hypot(tx - x, ty - y);
      [x, y] = resolveMove(colliders, [x + ((tx - x) / length) * STEP, y + ((ty - y) / length) * STEP], feet);
      feet = floorHeightAt(house, [x, y], feet);
    }
  }
  return { x, y, feet };
}

for (const house of [sampleHouse, sampleHouseUpstairs]) {
  describe(`walking ${house.id}`, () => {
    // The sample's back yard is a 0.5 m strip with no door, so nobody can walk there.
    const rooms = house.rooms.filter((room) => room.type !== "yard");
    for (const room of rooms) {
      it(`reaches ${room.id} from the street gate`, () => {
        const points = routeWaypoints(house, OUTSIDE, room.id);
        assert.ok(points, "no route");
        const end = walk(house, points);
        const [cx, cy] = rectCenter(room);
        assert.ok(Math.hypot(end.x - cx, end.y - cy) < ARRIVED, `stopped at ${end.x.toFixed(2)}, ${end.y.toFixed(2)}`);
        assert.ok(Math.abs(end.feet - room.floor * house.storeyHeight) < 0.01, "wrong floor");
      });
    }
  });
}

it("stops a walker at a wall", () => {
  const colliders = buildColliders(sampleHouse);
  const [, y] = resolveMove(colliders, [1.75, 3.9], 0);
  assert.ok(Math.abs(y - 3.9) > 0.3);
});
