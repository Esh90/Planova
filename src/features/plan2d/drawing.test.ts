import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleHouse, sampleHouseUpstairs } from "@/core/fixtures";
import { doorSwing, floorsOf, flipFor, hasOutsideWall, planNotes } from "./drawing";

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

it("opens a door into the room it serves", () => {
  const door = sampleHouse.openings.find(({ id }) => id === "d-parents");
  assert.ok(door);
  const path = doorSwing(door, roomOf("bed-parents"), flipFor(sampleHouse.plot.depth));
  const tipY = Number(path.split(" ")[5]);
  assert.ok(Math.abs(tipY - (13.7 - 11.2)) < 1e-6);
});
