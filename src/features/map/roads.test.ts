import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { planToLngLat } from "./geo";
import { bearingFromRoad, nearestRoad, roadLabels } from "./roads";
import type { Road } from "./roadList";

const center = { lat: 33.7, lng: 73 };
const at = (east: number, north: number) => planToLngLat({ center, width: 0, depth: 0, bearingDeg: 0 }, [east, north]);
const road = (name: string | null, from: [number, number], to: [number, number]): Road => ({ name, line: [at(...from), at(...to)] });
const NORTH = road("Street 3", [-50, 20], [50, 20]), SOUTH = road("Street 4", [50, -20], [-50, -20]);
const EAST = road("Lane 1", [30, -50], [30, 50]), WEST = road(null, [-15, 50], [-15, -50]);

describe("roads around a plot", () => {
  it("points from the road into the plot on every side", () => {
    assert.deepEqual([NORTH, SOUTH, EAST, WEST].map((only) => bearingFromRoad([only], center)), [180, 0, 270, 90]);
    assert.equal(bearingFromRoad([road("Slanted", [-50, -70], [50, 30])], center), 315);
    assert.equal(bearingFromRoad([], center), null);
  });

  it("finds the nearest road, with or without a name", () => {
    const nearest = nearestRoad([NORTH, EAST, WEST], center);
    assert.equal(nearest?.name, null);
    assert.ok(Math.abs((nearest?.metres ?? 0) - 15) < 0.01);
  });

  it("labels each named road once, never upside down", () => {
    const labels = roadLabels([NORTH, road("Street 3", [50, 90], [90, 90]), SOUTH, WEST, road("Far", [-50, 300], [50, 300])], center);
    assert.deepEqual(labels.map(({ name }) => name), ["Street 3", "Street 4"]);
    assert.ok(labels.every(({ angle }) => Math.abs(angle) < 1));
  });
});
