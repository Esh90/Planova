import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleHouse, sampleHouseUpstairs } from "@/core/fixtures";
import { floorsOf, hasOutsideWall, planNotes } from "./drawing";

const roomOf = (id: string) => {
  const room = sampleHouse.rooms.find((candidate) => candidate.id === id);
  assert.ok(room);
  return room;
};

it("notes that the sample washroom needs a duct", () => {
  assert.deepEqual(planNotes(sampleHouse), ["Washroom has no outside wall, so it needs a ventilation duct."]);
});

it("knows which rooms can have a window", () => {
  assert.ok(hasOutsideWall(roomOf("bed-sister"), sampleHouse));
  assert.ok(hasOutsideWall(roomOf("lounge"), sampleHouse));
  assert.ok(!hasOutsideWall(roomOf("hall"), sampleHouse));
});

it("lists the floors", () => {
  assert.deepEqual(floorsOf(sampleHouse), [0]);
  assert.deepEqual(floorsOf(sampleHouseUpstairs), [0, 1]);
});
