import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEMO_PLOT } from "@/features/map/demoPlot";
import { findRoads } from "./index";
import { MapElements, pickRoads } from "./pickRoads";

const geometry = [{ lat: 33.7, lon: 73 }, { lat: 33.7, lon: 73.001 }];
const line = [[73, 33.7], [73.001, 33.7]];
const pick = (elements: object[]) => pickRoads(MapElements.parse({ elements }).elements);

describe("roads", () => {
  it("prefers the English name of a road", () => {
    assert.deepEqual(pick([{ tags: { highway: "residential", name: "اسٹریٹ 3", "name:en": "Street 3" }, geometry }]), [{ name: "Street 3", line }]);
  });

  it("keeps a road without an English name, but doesn't name it", () => {
    assert.deepEqual(pick([{ tags: { highway: "residential", name: "اسٹریٹ" }, geometry }, { tags: { amenity: "bench" } }]), [{ name: null, line }]);
  });

  it("has a saved answer for the demo plot", async () => {
    assert.ok((await findRoads(DEMO_PLOT.center)).length > 0);
  });
});
