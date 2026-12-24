import assert from "node:assert/strict";
import { it } from "node:test";
import type { Vec2 } from "@/core/contracts";
import { clockAt, momentOfDay, seasonDate, shadedShare, shadeOnPlot, shadowOf, sunAt } from "./sun";

const ISLAMABAD = { lat: 33.7057, lng: 73.0392 };
const block: Vec2[] = [[0, 0], [10, 0], [10, 10], [0, 10]];
const near = (a: number, b: number, by = 0.01) => assert.ok(Math.abs(a - b) < by, `${a} is not near ${b}`);

it("casts a shadow away from the sun, as long as the building is tall at 45 degrees", () => {
  const shadow = shadowOf({ footprint: block, floors: 2 }, { altitude: 45, azimuth: 180 }, 0);
  assert.ok(shadow);
  near(Math.max(...shadow.map(([, y]) => y)), 16.4);
  near(Math.min(...shadow.map(([, y]) => y)), 0);
  near(Math.max(...shadow.map(([x]) => x)), 10);
});

it("turns the shadow with the plot", () => {
  // The plot looks east, so a sun in the south throws the shadow to the left of the plan.
  const shadow = shadowOf({ footprint: block, floors: 2 }, { altitude: 45, azimuth: 180 }, 90);
  assert.ok(shadow);
  near(Math.min(...shadow.map(([x]) => x)), -6.4);
});

it("has no shadow at night and measures how much of the plot is shaded", () => {
  assert.equal(shadowOf({ footprint: block, floors: 1 }, { altitude: -5, azimuth: 0 }, 0), null);
  near(shadedShare({ width: 10, depth: 20 }, [block]), 0.5);
  assert.equal(shadedShare({ width: 10, depth: 20 }, []), 0);
});

it("follows the real day in Islamabad", () => {
  const december = seasonDate("december", new Date("2026-03-01T06:00:00Z"));
  const noon = sunAt(momentOfDay(december, ISLAMABAD, 0.5), ISLAMABAD);
  near(noon.altitude, 90 - ISLAMABAD.lat - 23.4, 1);
  near(noon.azimuth, 180, 3);
  assert.match(clockAt(new Date("2026-12-21T07:00:00Z"), ISLAMABAD), /^12:00/);
  assert.ok(sunAt(momentOfDay(december, ISLAMABAD, 0.02), ISLAMABAD).azimuth < 180);
});

it("cuts a shadow along the sides of the plot", () => {
  const plot = { width: 10, depth: 20 };
  const cut = shadeOnPlot([[-5, 15], [5, 15], [5, 30], [-5, 30]], plot);
  assert.ok(cut.every(([x, y]) => x >= 0 && x <= 5 && y >= 15 && y <= 20));
  near(shadedShare(plot, [cut]), 5 / 6 / 8, 0.05);
  assert.deepEqual(shadeOnPlot([[20, 0], [30, 0], [30, 9]], plot), []);
});
