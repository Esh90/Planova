import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleHouse, sampleHouseUpstairs } from "@/core/fixtures";
import { buildAt, buildStages } from "./buildStages";

it("builds floor by floor, never going down, and finishes furnished", () => {
  for (const house of [sampleHouse, sampleHouseUpstairs]) {
    const stages = buildStages(house);
    const floors = Math.max(...house.rooms.map((r) => r.floor)) + 1;
    assert.equal(stages.filter((s) => s.label.endsWith("walls")).length, floors);
    let last = -1;
    for (let t = 0; t < stages.at(-1)!.until; t += 0.1) {
      const { height } = buildAt(stages, t);
      assert.ok(height >= last - 1e-9, `height dropped at ${t.toFixed(1)} s`);
      last = height;
    }
    assert.ok(stages.at(-1)!.furnished);
    assert.equal(buildAt(stages, 1e9).index, stages.length);
  }
});
