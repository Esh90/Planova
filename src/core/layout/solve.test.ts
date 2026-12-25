import assert from "node:assert/strict";
import { it } from "node:test";
import { Brief } from "@/core/contracts";
import { sampleHouse } from "@/core/fixtures";
import { applyPatch } from "./applyPatch";
import { generateHouse } from "./generateHouse";
import { addRoomNear, growAsMuchAsFits, growRoom, sizeChanges } from "./solve";

const roomy = generateHouse({ center: { lat: 33.7, lng: 73 }, width: 10.67, depth: 19.81, bearingDeg: 0 }, Brief.parse({ bedrooms: 3, washrooms: 3, cars: ["sedan"] }));

it("grows a room, and its operations give the same house when applied again", () => {
  const found = growRoom(roomy, "porch", "back", 1);
  assert.ok("ops" in found, "reason" in found ? found.reason : "");
  const again = applyPatch(roomy, { reason: "again", ops: found.ops as [never] });
  assert.ok(again.ok);
  assert.deepEqual(again.value.rooms, found.house.rooms);
  assert.ok(sizeChanges(roomy, found.house).some((line) => line.startsWith("Porch")));
});

it("grows only as much as fits, and says how much", () => {
  const found = growAsMuchAsFits(sampleHouse, "porch", "back", 3);
  assert.ok("ops" in found);
  assert.ok(found.grew > 0 && found.grew < 3);
});

it("puts a new room right next to the room asked for, and says where", () => {
  const found = addRoomNear(roomy, { type: "kitchen", label: "Dirty kitchen", nextToId: "kitchen", side: "back" });
  assert.ok("ops" in found, "reason" in found ? found.reason : "");
  const added = found.house.rooms.find((r) => r.label === "Dirty kitchen");
  const kitchen = found.house.rooms.find((r) => r.id === "kitchen");
  assert.ok(added && kitchen);
  const touches = Math.abs(added.x - (kitchen.x + kitchen.w)) < 1e-6 || Math.abs(kitchen.x - (added.x + added.w)) < 1e-6
    || Math.abs(added.y - (kitchen.y + kitchen.d)) < 1e-6 || Math.abs(kitchen.y - (added.y + added.d)) < 1e-6 || added.floor > kitchen.floor;
  assert.ok(touches, "the dirty kitchen is next to the kitchen");
  assert.match(found.where, /Kitchen/);
});
