import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type House, type TestContext, type TestId, VerifiedFix } from "@/core/contracts";
import { runTests } from "@/core/family-tests";
import { sampleBrief, sampleHouse, sampleHouseUpstairs, sampleNeighbours } from "@/core/fixtures";
import { applyPatch } from "@/core/layout/applyPatch";
import { carFitFixes } from "./carFitFixes";
import { findFixes } from "./index";

const context: TestContext = { neighbours: sampleNeighbours, brief: sampleBrief, date: new Date("2026-12-21T12:00:00Z") };
const failedTest = (house: House, id: TestId) => {
  const result = runTests(house, context).find(({ testId }) => testId === id);
  assert.equal(result?.status, "fail");
  return result;
};

describe("findFixes", () => {
  it("moves the washroom door to the hall first", () => {
    const fixes = findFixes(sampleHouse, failedTest(sampleHouse, "guestPrivacy"), context);
    assert.deepEqual(fixes[0].patch.ops, [{ op: "moveDoor", openingId: "d-wash", toRoomId: "hall" }]);
  });

  it("adds a privacy screen upstairs", () => {
    const fixes = findFixes(sampleHouseUpstairs, failedTest(sampleHouseUpstairs, "neighbourView"), context);
    assert.deepEqual(fixes[0].patch.ops, [{ op: "setScreen", openingId: "w-upper", screen: "slatted" }]);
  });

  it("returns only fixes that pass when applied, and at most two", () => {
    for (const [house, id] of [[sampleHouse, "guestPrivacy"], [sampleHouseUpstairs, "neighbourView"], [sampleHouse, "carFit"]] as const) {
      const fixes = findFixes(house, failedTest(house, id), context);
      assert.ok(fixes.length <= 2);
      for (const fix of fixes) {
        VerifiedFix.parse(fix);
        const changed = applyPatch(house, fix.patch);
        assert.ok(changed.ok);
        assert.equal(runTests(changed.value, context).find(({ testId }) => testId === id)?.status, "pass");
      }
    }
  });

  it("returns nothing when no idea works", () => {
    const sealed = { ...sampleHouse, rooms: sampleHouse.rooms.map((room) => ({ ...room, privacy: "private" as const })) };
    assert.deepEqual(findFixes(sealed, failedTest(sealed, "guestPrivacy"), context), []);
  });
});

it("asks for a porch deep enough for the sedan", () => {
  const [first] = carFitFixes(sampleHouse, failedTest(sampleHouse, "carFit"), context);
  assert.deepEqual(first.patch.ops, [{ op: "resizeRoom", roomId: "porch", side: "back", delta: 1.4 }]);
});
