import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleHouse, sampleHouseUpstairs } from "@/core/fixtures";
import { findStair, stairHeightAt } from "@/core/geometry";

const EPSILON = 1e-6;

it("has no stair in a one-storey house", () => {
  assert.equal(findStair(sampleHouse), null);
});

it("puts the stair on the lounge's right side, as the sample plan says", () => {
  const stair = findStair(sampleHouseUpstairs);
  assert.ok(stair);
  assert.ok(Math.abs(stair.x - 6.6) < EPSILON && Math.abs(stair.x + stair.w - 7.45) < EPSILON);
  assert.ok(Math.abs(stair.y - 4.35) < EPSILON && Math.abs(stair.y + stair.d - 8.0) < EPSILON);
  assert.equal(stairHeightAt(stair, stair.y, 3.2), 0);
  assert.equal(stairHeightAt(stair, stair.y + stair.d + 1, 3.2), 3.2);
});
