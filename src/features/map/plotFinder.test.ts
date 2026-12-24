import assert from "node:assert/strict";
import { it } from "node:test";
import type { Plot, Vec2 } from "@/core/contracts";
import { type LngLat, planToLngLat } from "./geo";
import { landStatus } from "./landCheck";
import { findPlots } from "./plotFinder";

const origin: Plot = { center: { lat: 33.7, lng: 73.05 }, width: 0, depth: 0, bearingDeg: 0 };
const at = (x: number, y: number): LngLat => planToLngLat(origin, [x, y]);
const square = (x: number, y: number, size: number): LngLat[] => ([[x, y], [x + size, y], [x + size, y + size], [x, y + size]] as Vec2[]).map(([px, py]) => at(px, py));
// An east-west street with houses on its north side, leaving one gap.
const street = { name: "Street 7", line: [at(-60, 0), at(60, 0)], halfWidth: 3 };
const houses = [-50, -40, -30, 0, 10, 20, 30, 40].map((x) => square(x, 5, 9));

it("offers vacant plots facing the street, clear of houses and the road", () => {
  const spots = findPlots(at(0, 0), { width: 7.62, depth: 13.72 }, { buildings: houses, roads: [street], publicLand: [], residential: [], reach: 150 });
  assert.ok(spots.length > 0, "no plots found");
  for (const { plot } of spots) assert.equal(landStatus(plot, houses, [street]), "free");
  const north = spots.filter(({ plot }) => plot.center.lat > origin.center.lat);
  assert.ok(north.some(({ plot }) => Math.abs(plot.bearingDeg - 0) < 1), "plots north of the street face it, looking north into the plot");
});

it("keeps plots inside the residential area when one is mapped", () => {
  const residential = [[at(-60, -40), at(-5, -40), at(-5, 40), at(-60, 40)]];
  const spots = findPlots(at(0, 0), { width: 7.62, depth: 13.72 }, { buildings: [], roads: [street], publicLand: [], residential, reach: 150 });
  assert.ok(spots.length > 0);
  for (const { plot } of spots) assert.ok(plot.center.lng < at(-5, 0)[0], "a plot lies outside the residential area");
});
