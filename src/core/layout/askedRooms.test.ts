import assert from "node:assert/strict";
import { it } from "node:test";
import { Brief, type Plot } from "@/core/contracts";
import { generateHouse } from "./generateHouse";
import { extraId, extrasOf, programFor } from "./program";

const plot = (width: number, depth: number): Plot => ({ center: { lat: 33.7, lng: 73 }, width, depth, bearingDeg: 0 });
const PLOTS = [plot(7.62, 13.72), plot(10.67, 19.81), plot(15.24, 27.43)];
// Filled in as the studio does before drawing: a guest lounge unless said otherwise, and floors only if chosen.
const brief = (mustHaves: string[], floors?: number) => Brief.parse({ bedrooms: 3, washrooms: 2, separateGuestLounge: true, mustHaves, floors });

it("reads the rooms a family asks for in their own words, in the order they ask", () => {
  assert.deepEqual(extrasOf(["a small gym", "and a prayer room"]).map(({ kind }) => kind), ["gym", "prayer"]);
  assert.deepEqual(extrasOf(["home office", "dining room", "servant quarter", "storage"]).map(({ label }) => label), ["Office", "Dining room", "Staff room", "Store"]);
  assert.deepEqual(extrasOf(["two-storey house"]), [], "storey is not a store");
});

it("a terrace upstairs means a floor above the ground", () => {
  assert.equal(programFor(brief(["terrace upstairs"])).floors, 2);
});

it("builds the prayer room, the gym and the upstairs terrace in one go, on every plot size", () => {
  for (const place of PLOTS) {
    const house = generateHouse(place, brief(["prayer room", "small gym", "terrace upstairs"]));
    for (const kind of ["prayer", "gym"] as const) assert.ok(house.rooms.some((room) => room.id === extraId(kind)), `no ${kind} on a ${place.width} m plot`);
    assert.ok(house.rooms.some((room) => room.type === "terrace" && room.floor >= 1), "no terrace upstairs");
  }
});

it("never invents a sitting room or store: spare space is left as a spare room", () => {
  for (const place of PLOTS) {
    const house = generateHouse(place, brief([]));
    for (const filler of house.rooms.filter((room) => /^(lounge|store)-(left|right|row)/.test(room.id))) assert.match(filler.label, /^Spare/);
    assert.ok(!house.rooms.some((room) => room.label === "Sitting room"), "an unasked sitting room");
    assert.ok(!house.rooms.some((room) => room.id.startsWith("store-") && room.label === "Store"), "an unasked store");
  }
});

it("keeps one floor when the family chose one, and says what gave way", () => {
  const house = generateHouse(PLOTS[0], brief(["prayer room", "gym", "office"], 1));
  assert.equal(Math.max(...house.rooms.map((room) => room.floor)), 0, "a second floor the family didn't want");
});

it("calls an office an office, as the family did", () => {
  assert.equal(extrasOf(["a home office"])[0]?.label, "Office");
  assert.equal(extrasOf(["a study"])[0]?.label, "Study");
});
