import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Neighbour, type Plot } from "@/core/contracts";
import { DEMO_PLOT } from "@/features/map/demoPlot";
import { planToLngLat } from "@/features/map/geo";
import { findNeighbours } from "./index";
import { toNeighbours } from "./toNeighbours";
import type { NeighbourSource } from "./types";

const plot: Plot = { center: { lat: 10, lng: 20 }, width: 8, depth: 14, bearingDeg: 30 };
const square = (id: string, x: number, y: number, size: number, floors?: number) => ({
  id, floors, outline: ([[x, y], [x + size, y], [x + size, y + size], [x, y + size]] as [number, number][]).map((p) => planToLngLat(plot, p)),
});
const source = (buildingsNear: NeighbourSource["buildingsNear"]): NeighbourSource => ({ buildingsNear });

describe("toNeighbours", () => {
  it("converts to plan metres, keeps known floors and marks estimates", () => {
    const [near, far] = toNeighbours([square("far", 30, 0, 10), square("near", 9, 0, 10, 3)], plot);
    assert.equal(near.id, "near");
    assert.ok(Math.abs(near.footprint[0][0] - 9) < 1e-3);
    assert.deepEqual([near.floors, near.floorsSource, far.floors, far.floorsSource], [3, "osm", 2, "estimated"]);
    Neighbour.parse(near);
  });

  it("drops the building that stands on the plot, and distant ones", () => {
    assert.deepEqual(toNeighbours([square("old", 0, 0, 10), square("small", 2, 2, 2), square("distant", 200, 0, 10)], plot), []);
  });
});

describe("findNeighbours", () => {
  it("uses typical blocks when the map service is down or has no buildings", async () => {
    const down = await findNeighbours(plot, source(async () => { throw new Error("busy"); }));
    const empty = await findNeighbours(plot, source(async () => []));
    assert.deepEqual([down.origin, down.neighbours.length, empty.origin], ["typical", 4, "typical"]);
  });

  it("uses the saved demo area without any network", async () => {
    const found = await findNeighbours(DEMO_PLOT, source(async () => { throw new Error("must not be called"); }));
    assert.equal(found.origin, "mapped");
    assert.ok(found.neighbours.length > 5);
  });
});
