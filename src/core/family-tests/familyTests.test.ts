import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Brief, type House, type TestContext, type TestId, TestResult } from "@/core/contracts";
import { sampleBrief, sampleHouse, sampleHouseUpstairs, sampleNeighbours } from "@/core/fixtures";
import { applyPatch } from "@/core/layout/applyPatch";
import { runTests } from "./index";

const context: TestContext = { neighbours: sampleNeighbours, brief: sampleBrief, date: new Date("2026-12-21T12:00:00Z") };
const resultOf = (house: House, id: TestId, change: Partial<TestContext> = {}) => {
  const result = runTests(house, { ...context, ...change }).find(({ testId }) => testId === id);
  assert.ok(result);
  return TestResult.parse(result);
};
const patched = (house: House, ops: Parameters<typeof applyPatch>[1]["ops"]) => {
  const result = applyPatch(house, { reason: "test", ops });
  assert.ok(result.ok);
  return result.value;
};
const withPorch = (d: number): House => ({ ...sampleHouse, rooms: sampleHouse.rooms.map((room) => (room.id === "porch" ? { ...room, d } : room)) });
const withCars = (cars: Brief["cars"]) => ({ brief: { ...sampleBrief, cars } });

describe("guest privacy", () => {
  it("fails on the sample house, because the walk crosses the sister's bedroom", () => {
    const result = resultOf(sampleHouse, "guestPrivacy");
    assert.equal(result.status, "fail");
    assert.deepEqual(result.evidence.roomIds, ["bed-sister"]);
  });

  it("passes after the washroom door moves to the hall", () => {
    const result = resultOf(patched(sampleHouse, [{ op: "moveDoor", openingId: "d-wash", toRoomId: "hall" }]), "guestPrivacy");
    assert.equal(result.status, "pass");
    assert.deepEqual(result.evidence.roomIds, ["washroom"]);
  });

  it("walks only through doors and openings", () => {
    const { path } = resultOf(sampleHouse, "guestPrivacy").evidence;
    const doors = ["d-guest", "o-hall", "d-sister", "d-wash"].map((id) => sampleHouse.openings.find((o) => o.id === id)?.center);
    assert.deepEqual(path?.slice(1, -1).map(([x, y]) => [x, y]), doors);
  });

  it("fails when no washroom can be reached", () => {
    const sealed = { ...sampleHouse, openings: sampleHouse.openings.filter(({ id }) => id !== "d-wash") };
    assert.equal(resultOf(sealed, "guestPrivacy").status, "fail");
  });
});

describe("neighbour view", () => {
  it("passes on the ground floor, behind the boundary wall", () => {
    assert.equal(resultOf(sampleHouse, "neighbourView").status, "pass");
  });

  it("fails when an upstairs window faces the house across the street", () => {
    const result = resultOf(sampleHouseUpstairs, "neighbourView");
    assert.equal(result.status, "fail");
    assert.deepEqual(result.evidence.roomIds, ["bed-upper"]);
    assert.ok((result.measured?.value ?? 0) > 20);
    assert.ok(result.evidence.rays?.every(({ from }) => from[1] === -13));
  });

  it("passes with a privacy screen, and shows the blocked view", () => {
    const result = resultOf(patched(sampleHouseUpstairs, [{ op: "setScreen", openingId: "w-upper", screen: "slatted" }]), "neighbourView");
    assert.equal(result.status, "pass");
    assert.ok(result.evidence.rays?.length && result.evidence.rays.every(({ blocked }) => blocked));
  });

  it("ignores neighbours that are too far away to see in", () => {
    const neighbours = sampleNeighbours.map((n) => (n.id === "across"
      ? { ...n, footprint: n.footprint.map(([x, y]): [number, number] => [x, y - 40]) } : n));
    assert.equal(resultOf(sampleHouseUpstairs, "neighbourView", { neighbours }).status, "pass");
  });

  it("gives the same answer for a clockwise footprint", () => {
    const neighbours = sampleNeighbours.map((n) => ({ ...n, footprint: [...n.footprint].reverse() }));
    assert.equal(resultOf(sampleHouseUpstairs, "neighbourView", { neighbours }).status, "fail");
  });

  it("does not apply without neighbours", () => {
    assert.equal(resultOf(sampleHouseUpstairs, "neighbourView", { neighbours: [] }).status, "not-applicable");
  });
});

describe("car fit", () => {
  it("fails for a sedan in a 3.9 m deep porch", () => {
    const result = resultOf(sampleHouse, "carFit");
    assert.equal(result.status, "fail");
    assert.equal(result.measured?.value, 3.9);
    assert.equal(result.measured?.target.toFixed(1), "5.3");
  });

  it("passes once the porch is deep enough", () => {
    assert.equal(resultOf(withPorch(5.3), "carFit").status, "pass");
  });

  it("fits two cars side by side but not three", () => {
    assert.equal(resultOf(withPorch(5.3), "carFit", withCars(["sedan", "hatchback"])).status, "pass");
    assert.equal(resultOf(withPorch(5.3), "carFit", withCars(["sedan", "sedan", "sedan"])).status, "fail");
  });

  it("does not apply without a car", () => {
    assert.equal(resultOf(sampleHouse, "carFit", withCars([])).status, "not-applicable");
  });
});

it("runs every test in under 100 ms", () => {
  const start = performance.now();
  runTests(sampleHouseUpstairs, context);
  assert.ok(performance.now() - start < 100);
});
