import assert from "node:assert/strict";
import { it } from "node:test";
import { samplePlot } from "@/core/fixtures";
import { solarMoment, sunPosition } from "@/core/geometry";

it("puts the noon sun in the south and high in summer at the sample plot", () => {
  const winter = sunPosition(samplePlot, solarMoment(samplePlot, 2026, 11, 21, 12));
  const summer = sunPosition(samplePlot, solarMoment(samplePlot, 2027, 5, 21, 12));
  // Islamabad is about 33.6 degrees north: about 33 degrees at winter noon, about 80 in summer.
  assert.ok(Math.abs(winter.altitudeDeg - 33) < 2, `winter noon altitude ${winter.altitudeDeg}`);
  assert.ok(summer.altitudeDeg > 75, `summer noon altitude ${summer.altitudeDeg}`);
  assert.ok(Math.abs(winter.azimuthDeg - 180) < 5, `winter noon azimuth ${winter.azimuthDeg}`);
  // The sample plot faces north from the road, so south is plan -y, towards the street.
  assert.ok(winter.direction[1] < -0.7);
});

it("turns with the plot's bearing and sets below the horizon at night", () => {
  const turned = { ...samplePlot, bearingDeg: 90 };
  const noon = sunPosition(turned, solarMoment(turned, 2026, 11, 21, 12));
  // Facing east from the road, south lies to the plan's right (+x).
  assert.ok(noon.direction[0] > 0.7);
  const night = sunPosition(samplePlot, solarMoment(samplePlot, 2026, 11, 21, 23));
  assert.ok(night.altitudeDeg < 0);
});
