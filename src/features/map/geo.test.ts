import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Vec2 } from "@/core/contracts";
import { lngLatToPlan, normaliseBearing, planToLngLat } from "./geo";

const plotAt = (bearingDeg: number) => ({ center: { lat: 33.65, lng: 73 }, width: 8, depth: 14, bearingDeg });

describe("plan and map coordinates", () => {
  it("returns to the same point for any bearing", () => {
    for (const bearing of [0, 37, 90, 215, 359]) {
      const point: Vec2 = [1.5, -9];
      const [x, y] = lngLatToPlan(plotAt(bearing), planToLngLat(plotAt(bearing), point));
      assert.ok(Math.abs(x - point[0]) < 1e-6 && Math.abs(y - point[1]) < 1e-6, `bearing ${bearing}`);
    }
  });

  it("puts the back of the plot north at bearing 0 and east at bearing 90", () => {
    const north = planToLngLat(plotAt(0), [4, 14]);
    assert.ok(north[1] > 33.65 && Math.abs(north[0] - 73) < 1e-9);
    const east = planToLngLat(plotAt(90), [4, 14]);
    assert.ok(east[0] > 73 && Math.abs(east[1] - 33.65) < 1e-9);
  });

  it("puts plan right to the east at bearing 0", () => {
    assert.ok(planToLngLat(plotAt(0), [8, 7])[0] > 73);
  });

  it("keeps bearings between 0 and 359", () => {
    assert.equal(normaliseBearing(-90), 270);
    assert.equal(normaliseBearing(360), 0);
  });
});
