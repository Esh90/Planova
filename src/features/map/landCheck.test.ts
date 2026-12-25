import assert from "node:assert/strict";
import { it } from "node:test";
import type { Plot, Vec2 } from "@/core/contracts";
import { type LngLat, planToLngLat } from "./geo";
import { landStatus, nearestFreeSpot, publicLandAt } from "./landCheck";

const plot: Plot = { center: { lat: 33.7, lng: 73.05 }, width: 8, depth: 14, bearingDeg: 20 };
const square = (x: number, y: number, size: number): LngLat[] =>
  ([[x, y], [x + size, y], [x + size, y + size], [x, y + size]] as Vec2[]).map((p) => planToLngLat(plot, p));
const road = (from: Vec2, to: Vec2) => ({ name: "Street 1", line: [planToLngLat(plot, from), planToLngLat(plot, to)] });

it("blocks a plot on a building or a road and allows open land", () => {
  assert.equal(landStatus(plot, [square(2, 3, 5)], []), "building");
  assert.equal(landStatus(plot, [square(9, 0, 6)], []), "free", "a house next door is not on the plot");
  assert.equal(landStatus(plot, [square(30, 30, 5)], [road([-10, 7], [20, 7])]), "road");
  assert.equal(landStatus(plot, [square(30, 30, 5)], [road([-10, -4], [20, -4])]), "free", "a road in front is fine");
  assert.equal(landStatus(plot, [], []), "unknown");
});

it("finds the nearest open spot next to the building in the way", () => {
  const spot = nearestFreeSpot(plot, [square(0, 0, 8)], []);
  assert.ok(spot);
  assert.equal(landStatus(spot, [square(0, 0, 8)], []), "free");
});

it("refuses public land such as a sports ground, and says what it is", () => {
  const ground = { kind: "sports ground", outline: square(-5, -5, 30) };
  assert.equal(publicLandAt(plot, [ground]), "sports ground");
  assert.equal(publicLandAt(plot, [{ kind: "park", outline: square(40, 40, 10) }]), null);
  const spot = nearestFreeSpot(plot, [square(60, 60, 4)], [], [ground]);
  assert.ok(spot && publicLandAt(spot, [ground]) === null, "the free spot is off the ground");
});
