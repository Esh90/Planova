import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sampleHouse } from "@/core/fixtures";
import { applyPatch } from "./applyPatch";

describe("applyPatch", () => {
  it("moves the washroom door to the hall and leaves the original unchanged", () => {
    const result = applyPatch(sampleHouse, { reason: "privacy", ops: [{ op: "moveDoor", openingId: "d-wash", toRoomId: "hall" }] });
    assert.ok(result.ok);
    const door = result.value.openings.find((opening) => opening.id === "d-wash");
    assert.ok(door);
    assert.deepEqual(door.between, ["hall", "washroom"]);
    assert.ok(Math.abs(door.center[0] - 3.5) < 0.01);
    assert.ok(Math.abs(door.center[1] - 8.55) < 0.01);
    assert.equal(sampleHouse.openings.find((opening) => opening.id === "d-wash")?.between[0], "bed-sister");
  });

  it("rejects a door between rooms that do not touch", () => {
    const result = applyPatch(sampleHouse, { reason: "test", ops: [{ op: "moveDoor", openingId: "d-wash", toRoomId: "bed-parents" }] });
    assert.ok(!result.ok);
    assert.equal(result.error.code, "no-shared-wall");
  });
});
