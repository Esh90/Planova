import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { House, PatchOp } from "@/core/contracts";
import { sampleHouse } from "@/core/fixtures";
import { OUTSIDE, routeWaypoints, simulateWalk } from "@/core/geometry";
import { applyPatch } from "./applyPatch";
import { generateHouse } from "./generateHouse";
import { reachableRooms } from "./validate";

const EPSILON = 1e-6;
const apply = (house: House, ...ops: PatchOp[]) => applyPatch(house, { reason: "test", ops: ops as [PatchOp, ...PatchOp[]] });
const roomOf = (house: House, id: string) => house.rooms.find((r) => r.id === id);
const openingOf = (house: House, id: string) => house.openings.find((o) => o.id === id);
const snapshot = JSON.stringify(sampleHouse);

describe("applyPatch", () => {
  it("never changes the original house", () => {
    apply(sampleHouse, { op: "resizeRoom", roomId: "porch", side: "back", delta: 0.6 }, { op: "addRoom", type: "bedroom", floor: 1, label: "Room" });
    apply(sampleHouse, { op: "resizeRoom", roomId: "porch", side: "back", delta: 9 });
    assert.equal(JSON.stringify(sampleHouse), snapshot);
  });

  it("applies every operation or none", () => {
    const result = apply(sampleHouse, { op: "setFinish", key: "wall", value: "sage" }, { op: "setScreen", openingId: "nope", screen: "slatted" });
    assert.ok(!result.ok);
    assert.equal(result.error.code, "not-found");
  });

  it("refuses a change that cuts the house off from the street", () => {
    const result = apply(sampleHouse, { op: "moveDoor", openingId: "d-main", toRoomId: "guest-lounge" });
    assert.ok(!result.ok);
    assert.match(result.error.message, /no longer walk/);
  });
});

describe("moveDoor", () => {
  it("moves the washroom door to the hall", () => {
    const result = apply(sampleHouse, { op: "moveDoor", openingId: "d-wash", toRoomId: "hall" });
    assert.ok(result.ok);
    const door = openingOf(result.value, "d-wash");
    assert.deepEqual(door?.between, ["hall", "washroom"]);
    assert.ok(Math.abs(door!.center[0] - 3.5) < 0.01 && Math.abs(door!.center[1] - 8.55) < 0.01);
  });

  it("rejects a door between rooms that do not touch", () => {
    const result = apply(sampleHouse, { op: "moveDoor", openingId: "d-wash", toRoomId: "bed-parents" });
    assert.ok(!result.ok);
    assert.equal(result.error.code, "no-shared-wall");
  });
});

describe("resizeRoom", () => {
  it("deepens the porch and shrinks the rooms behind it, moving their front wall", () => {
    const result = apply(sampleHouse, { op: "resizeRoom", roomId: "porch", side: "back", delta: 0.6 });
    assert.ok(result.ok);
    assert.ok(Math.abs(roomOf(result.value, "porch")!.d - 4.5) < EPSILON);
    assert.ok(Math.abs(roomOf(result.value, "guest-lounge")!.y - 4.5) < EPSILON);
    assert.ok(Math.abs(roomOf(result.value, "guest-lounge")!.d - 3.0) < EPSILON);
    assert.ok(Math.abs(roomOf(result.value, "lounge")!.d - 3.5) < EPSILON);
    assert.ok(Math.abs(openingOf(result.value, "d-main")!.center[1] - 4.5) < EPSILON);
    assert.ok(Math.abs(openingOf(result.value, "w-guest")!.center[1] - 4.5) < EPSILON);
  });

  it("refuses to make a room smaller than its minimum", () => {
    const result = apply(sampleHouse, { op: "resizeRoom", roomId: "porch", side: "back", delta: 1.4 });
    assert.ok(!result.ok);
    assert.equal(result.error.code, "too-small");
  });

  it("moves the whole wall, so rooms beside the resized one move with it", () => {
    const result = apply(sampleHouse, { op: "resizeRoom", roomId: "lounge", side: "front", delta: 0.5 });
    assert.ok(result.ok, !result.ok ? result.error.message : "");
    assert.ok(Math.abs(roomOf(result.value, "lounge")!.y - 3.4) < EPSILON);
    assert.ok(Math.abs(roomOf(result.value, "guest-lounge")!.y - 3.4) < EPSILON, "the guest lounge on the same wall grows too");
    assert.ok(Math.abs(roomOf(result.value, "porch")!.d - 3.4) < EPSILON);
  });

  it("refuses to grow past the plot", () => {
    const result = apply(sampleHouse, { op: "resizeRoom", roomId: "bed-sister", side: "left", delta: 0.5 });
    assert.ok(!result.ok);
    assert.equal(result.error.code, "outside-plot");
  });
});

describe("addRoom", () => {
  const result = apply(sampleHouse, { op: "addRoom", type: "bedroom", floor: 1, label: "My bedroom" });

  it("adds a bedroom upstairs over the guest lounge, with a terrace for the stair", () => {
    assert.ok(result.ok);
    const room = roomOf(result.value, "bedroom-upper");
    assert.deepEqual([room?.floor, room?.x, room?.y, room?.label], [1, 0, 3.9, "My bedroom"]);
    assert.ok(roomOf(result.value, "terrace"));
    assert.ok(openingOf(result.value, "w-bedroom-upper"), "front window");
  });

  it("lets you walk up the stair into the new room", () => {
    assert.ok(result.ok);
    assert.ok(reachableRooms(result.value).has("bedroom-upper"));
    const points = routeWaypoints(result.value, OUTSIDE, "bedroom-upper");
    assert.ok(points);
    const [, , feet] = simulateWalk(result.value, points);
    assert.ok(Math.abs(feet - sampleHouse.storeyHeight) < 0.01);
  });

  it("carves a second upstairs room out of the terrace", () => {
    assert.ok(result.ok);
    const second = apply(result.value, { op: "addRoom", type: "washroom", floor: 1, label: "Upstairs washroom" });
    assert.ok(second.ok, second.ok ? "" : second.error.message);
    assert.ok(reachableRooms(second.value).has("washroom-upper"));
  });

  it("adds rooms to a generated two-storey house", () => {
    const house = generateHouse({ ...sampleHouse.plot, width: 10.7, depth: 19.8 }, { people: [], bedrooms: 3, floors: 2, mustHaves: [] });
    const added = apply(house, { op: "addRoom", type: "bedroom", floor: 1, label: "Guest bedroom" });
    assert.ok(added.ok, added.ok ? "" : added.error.message);
  });

  it("refuses the ground floor, where there is no free space", () => {
    const ground = apply(sampleHouse, { op: "addRoom", type: "store", floor: 0, label: "Store" });
    assert.ok(!ground.ok);
    assert.equal(ground.error.code, "unsupported");
  });
});

describe("moveWindow", () => {
  it("moves a window to an outside wall", () => {
    const result = apply(sampleHouse, { op: "moveWindow", openingId: "w-sister", toSide: "left" });
    assert.ok(result.ok);
    const window = openingOf(result.value, "w-sister");
    assert.equal(window?.axis, "y");
    assert.equal(window?.center[0], 0);
    assert.equal(window?.sill, 0.75);
  });

  it("refuses a side with no outside wall", () => {
    const result = apply(sampleHouse, { op: "moveWindow", openingId: "w-sister", toSide: "right" });
    assert.ok(!result.ok);
    assert.equal(result.error.code, "no-shared-wall");
  });
});

describe("setScreen and setFinish", () => {
  it("adds a privacy screen", () => {
    const result = apply(sampleHouse, { op: "setScreen", openingId: "w-guest", screen: "slatted" });
    assert.ok(result.ok);
    assert.equal(openingOf(result.value, "w-guest")?.screen, "slatted");
  });

  it("changes a finish", () => {
    const result = apply(sampleHouse, { op: "setFinish", key: "floor", value: "wood" });
    assert.ok(result.ok);
    assert.equal(result.value.finishes.floor, "wood");
  });
});
