import assert from "node:assert/strict";
import { it } from "node:test";
import { islamabadNear } from "./index";

// G-9 Markaz, in the middle of Islamabad: the saved data has its houses, streets and land use.
const G9 = { lat: 33.6938, lng: 73.0289 };

it("reads the buildings, roads and land around a place in Islamabad", async () => {
  const land = await islamabadNear(G9, 150);
  assert.ok(land, "no Islamabad data here");
  assert.ok(land.buildings.length > 20, `only ${land.buildings.length} buildings`);
  assert.ok(land.roads.length > 3, `only ${land.roads.length} roads`);
  assert.ok(land.roads.every(({ line }) => line.length >= 2));
  assert.ok(land.residential.length + land.publicLand.length > 0, "no land use");
  assert.equal(new Set(land.buildings.map(({ id }) => id)).size, land.buildings.length, "building ids repeat");
});

it("has nothing for a place outside Islamabad", async () => {
  assert.equal(await islamabadNear({ lat: 24.86, lng: 67.01 }, 150), null);
});
