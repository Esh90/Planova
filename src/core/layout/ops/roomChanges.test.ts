import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { House, PatchOp } from "@/core/contracts";
import { sampleHouse } from "@/core/fixtures";
import { applyPatch } from "../applyPatch";
import { reachableRooms } from "../validate";

const apply = (house: House, ...ops: PatchOp[]) => applyPatch(house, { reason: "test", ops: ops as [PatchOp, ...PatchOp[]] });
const roomOf = (house: House, id: string) => house.rooms.find((r) => r.id === id);

describe("changeRoom", () => {
  it("turns a room into another kind in place, keeping its doors", () => {
    const result = apply(sampleHouse, { op: "changeRoom", roomId: "guest-lounge", type: "kitchen", label: "Dirty kitchen" });
    assert.ok(result.ok, !result.ok ? result.error.message : "");
    const room = roomOf(result.value, "guest-lounge");
    assert.deepEqual([room?.type, room?.label], ["kitchen", "Dirty kitchen"]);
    assert.equal(result.value.openings.length, sampleHouse.openings.length);
    assert.ok(reachableRooms(result.value).has("guest-lounge"));
  });

  it("can just rename a room", () => {
    const result = apply(sampleHouse, { op: "changeRoom", roomId: "kitchen", label: "Clean kitchen" });
    assert.ok(result.ok);
    assert.equal(roomOf(result.value, "kitchen")?.type, "kitchen");
  });
});

describe("splitRoom", () => {
  it("takes a strip off a room for a new room with a door into it", () => {
    const result = apply(sampleHouse, { op: "splitRoom", roomId: "bed-sister", side: "back", size: 1.2, type: "store", label: "Store" });
    assert.ok(result.ok, !result.ok ? result.error.message : "");
    const [bedroom, store] = [roomOf(result.value, "bed-sister"), roomOf(result.value, "store")];
    assert.ok(bedroom && store);
    assert.ok(Math.abs(store.d - 1.2) < 1e-6 && Math.abs(bedroom.d - 2.9) < 1e-6);
    assert.ok(Math.abs(store.y - (bedroom.y + bedroom.d)) < 1e-6, "the store is behind the bedroom");
    assert.ok(result.value.openings.some((o) => o.kind === "door" && o.between.includes("store") && o.between.includes("bed-sister")));
    assert.ok(reachableRooms(result.value).has("store"));
  });

  it("says plainly when the room left over would be too small", () => {
    const result = apply(sampleHouse, { op: "splitRoom", roomId: "kitchen", side: "right", size: 2, type: "kitchen", label: "Dirty kitchen" });
    assert.ok(!result.ok);
    assert.match(result.error.message, /too small|at least/);
  });
});
