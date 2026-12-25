import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleHouse, sampleNeighbours } from "@/core/fixtures";
import { sunlightMap } from "@/core/geometry";

it("lets winter sun into the street-facing lounge through its window", () => {
  const map = sunlightMap(sampleHouse, sampleNeighbours, [2026, 11, 21]);
  assert.ok(map.daylightHours > 7 && map.daylightHours < 11, `daylight ${map.daylightHours}`);
  assert.ok(map.rooms.lounge > 0, "no sun in the lounge");
  for (const sample of map.samples) assert.ok(sample.hours <= map.daylightHours);
});

it("keeps sun out when the house has no windows or doors", () => {
  const sealed = { ...sampleHouse, openings: [] };
  const map = sunlightMap(sealed, sampleNeighbours, [2026, 11, 21]);
  for (const [id, hours] of Object.entries(map.rooms)) assert.equal(hours, 0, id);
});
