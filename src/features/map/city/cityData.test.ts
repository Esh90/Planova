import assert from "node:assert/strict";
import { it } from "node:test";
import { categoryOf, kindOf } from "../landKinds";
import { PLOT_PRESETS } from "../plotSizes";
import { type City, citySpot, citySpotsNear, inCity, isCitySpot, presetOf } from "./cityData";

const [small, medium] = PLOT_PRESETS;
// A square "city" about 1 km across with three medium plots: two close together, one 600 m away.
const city: City = {
  boundary: [[[73, 33.7], [73.01, 33.7], [73.01, 33.71], [73, 33.71]]],
  data: {
    sizes: { medium: [[73.002, 33.702, 90, 0, 0], [73.0021, 33.702, 90, 0, -1], [73.008, 33.706, 180, -1, 0]] },
    roads: ["Street 12"], areas: ["G-11/2"], sources: [],
  },
};

it("knows which places are inside the city", () => {
  assert.equal(inCity(city, [73.005, 33.705]), true);
  assert.equal(inCity(city, [73.02, 33.705]), false);
});

it("matches only the standard plot sizes", () => {
  assert.equal(presetOf(medium), "medium");
  assert.equal(presetOf({ width: 10, depth: 20 }), null);
});

it("turns a row of the data into a plot with its street and area", () => {
  const spot = citySpot(city, "medium", 0);
  assert.ok(spot && isCitySpot(spot));
  assert.equal(spot.road, "Street 12");
  assert.equal(spot.area, "G-11/2");
  assert.equal(spot.plot.width, medium.width);
  assert.equal(spot.plot.bearingDeg, 90);
  assert.equal(citySpot(city, "medium", 1)?.area, undefined);
  assert.equal(citySpot(city, "small", 0), null, "no small plots in this data");
  assert.notEqual(small.id, medium.id);
});

it("offers the plots near a place, nearest first, within the distance", () => {
  const near = citySpotsNear(city, "medium", [73.0021, 33.702], 250, 10);
  assert.deepEqual(near.map(({ id }) => id), ["city-medium-1", "city-medium-0"]);
  assert.equal(citySpotsNear(city, "medium", [73.0021, 33.702], 250, 1).length, 1);
});

it("sorts land into map groups and plain words", () => {
  assert.equal(categoryOf({ landuse: "residential" }), "residential");
  assert.equal(categoryOf({ leisure: "park" }), "green");
  assert.equal(categoryOf({ amenity: "school" }), "public");
  assert.equal(categoryOf({ office: "diplomatic" }), "restricted");
  assert.equal(categoryOf({ highway: "residential" }), null);
  assert.equal(kindOf({ landuse: "construction" }), "construction site");
  assert.equal(kindOf({ landuse: "residential" }), null, "homes are not blocked land");
});
