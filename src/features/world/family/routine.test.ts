import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleBrief, sampleHouse, samplePlot } from "@/core/fixtures";
import { generateHouse } from "@/core/layout/generateHouse";
import { familyOf } from "./family";
import { whereAt } from "./routine";

it("reads the family from whose bedrooms are whose", () => {
  const family = familyOf(sampleHouse);
  assert.deepEqual(family.map((m) => m.name), ["Sister", "Mother", "Father"]);
  assert.deepEqual(family.map((m) => m.kind), ["woman", "woman", "man-1"]);
  assert.equal(family[0].role, "child");
});

it("puts everyone somewhere real at every hour, and children at school in the morning", () => {
  const house = generateHouse({ ...samplePlot, width: 10.7, depth: 19.8 }, {
    ...sampleBrief, people: [{ name: "Dada", role: "elder" }, ...sampleBrief.people], bedrooms: 3, mustHaves: ["prayer room", "a big back garden"],
  });
  const family = familyOf(house);
  assert.ok(family.some((m) => m.role === "elder"), "no elder");
  for (let hour = 5; hour < 24; hour += 0.5) {
    family.forEach((member, i) => {
      const { room } = whereAt(house, member, hour, i);
      if (room) assert.ok(house.rooms.includes(room));
    });
  }
  const sister = familyOf(sampleHouse).find((m) => m.role === "child");
  assert.ok(sister);
  assert.equal(whereAt(sampleHouse, sister, 11, 0).room, null);
  assert.equal(whereAt(sampleHouse, sister, 23, 0).room?.id, "bed-sister");
  const elder = family.find((m) => m.role === "elder")!;
  // At dawn the elder prays: in the prayer room if the plan has one, otherwise in their own room.
  const hasPrayerRoom = house.rooms.some((r) => r.type === "prayer");
  assert.equal(whereAt(house, elder, 5.5, 0).room?.type, hasPrayerRoom ? "prayer" : "bedroom");
});
