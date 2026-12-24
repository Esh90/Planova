import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { House, Neighbour } from "@/core/contracts";
import { sampleBrief, sampleHouse, sampleHouseUpstairs, sampleNeighbours, samplePlot } from "@/core/fixtures";
import { OUTSIDE, buildColliders, containsPoint, isWalkableRoom, planRoute, routeWaypoints, simulateWalk } from "@/core/geometry";
import { generateHouse } from "../generateHouse";
import { furnitureColliders, placeFurniture } from "./index";

/** The sample neighbours fit the 25 x 45 ft plot only, so the larger plot is tried on its own. */
const HOUSES: [House, Neighbour[]][] = [
  [sampleHouse, sampleNeighbours],
  [sampleHouseUpstairs, sampleNeighbours],
  [generateHouse(samplePlot, sampleBrief), sampleNeighbours],
  [generateHouse({ ...samplePlot, width: 10.7, depth: 19.8 }, { ...sampleBrief, bedrooms: 4, washrooms: 3, floors: 2 }), []],
  [generateHouse({ ...samplePlot, width: 10.7, depth: 19.8 }, { ...sampleBrief, floors: undefined, mustHaves: ["open plan", "corner plot"] }), []],
  [generateHouse(samplePlot, { ...sampleBrief, floors: undefined, bedrooms: 2, mustHaves: ["side entrance"] }), []],
];

for (const [house, neighbours] of HOUSES) {
  describe(`walking round the furniture in ${house.id}`, () => {
    const furniture = furnitureColliders(house, placeFurniture(house));
    const colliders = buildColliders(house, neighbours, furniture);
    for (const room of house.rooms.filter(isWalkableRoom)) {
      it(`reaches ${room.id} without walking through anything`, () => {
        const waypoints = routeWaypoints(house, OUTSIDE, room.id);
        assert.ok(waypoints);
        const route = planRoute(house, waypoints, colliders);
        const goal = route[route.length - 1];
        assert.ok(containsPoint(room, [goal[0], goal[1]]), `route ends outside ${room.id}`);
        const [x, y] = simulateWalk(house, route, neighbours, furniture);
        assert.ok(Math.hypot(x - goal[0], y - goal[1]) < 0.2, `stopped at ${x.toFixed(2)}, ${y.toFixed(2)}, not ${goal[0].toFixed(2)}, ${goal[1].toFixed(2)}`);
      });
    }
  });
}
