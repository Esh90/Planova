import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { House } from "@/core/contracts";
import { sampleHouse, sampleHouseUpstairs } from "@/core/fixtures";
import { applyPatch } from "@/core/layout/applyPatch";
import { planOf } from "./planOf";
import { overlaps, type Rect } from "./sheet";

const mirrored: House = {
  ...sampleHouse, id: "mirrored",
  rooms: sampleHouse.rooms.map((room) => ({ ...room, x: sampleHouse.plot.width - room.x - room.w })),
  openings: sampleHouse.openings.map((opening) => ({ ...opening, center: [sampleHouse.plot.width - opening.center[0], opening.center[1]] })),
};
const SCALE = 1.5;
const larger: House = {
  ...sampleHouse, id: "larger", plot: { ...sampleHouse.plot, width: sampleHouse.plot.width * SCALE, depth: sampleHouse.plot.depth * SCALE },
  rooms: sampleHouse.rooms.map((room) => ({ ...room, x: room.x * SCALE, y: room.y * SCALE, w: room.w * SCALE, d: room.d * SCALE })),
  openings: sampleHouse.openings.map((opening) => ({ ...opening, center: [opening.center[0] * SCALE, opening.center[1] * SCALE] })),
};
const moved = applyPatch(sampleHouse, { reason: "test", ops: [{ op: "moveDoor", openingId: "d-wash", toRoomId: "hall" }] });
assert.ok(moved.ok);

const inside = (box: Rect, room: Rect) =>
  box.x >= room.x - 1e-6 && box.y >= room.y - 1e-6 && box.x + box.w <= room.x + room.w + 1e-6 && box.y + box.h <= room.y + room.h + 1e-6;
const houses = [["sample", sampleHouse, 0], ["upstairs", sampleHouseUpstairs, 1], ["mirrored", mirrored, 0], ["larger", larger, 0], ["washroom door moved", { ...moved.value, id: "moved" }, 0]] as const;

for (const [name, house, floor] of houses) {
  for (const compact of [false, true]) {
    describe(`${name}${compact ? ", phone" : ""}`, () => {
      const plan = planOf(house, floor, ["sedan"], compact);
      const zones = plan.openings.flatMap((opening) => opening.zones);
      it("keeps furniture inside its room and clear of doors", () => {
        for (const { room, inside: free, pieces } of plan.rooms) {
          for (const { kind, box } of pieces) {
            assert.ok(inside(box, free), `${kind} in ${room.id} crosses a wall`);
            assert.ok(!zones.some((zone) => overlaps(zone, box)), `${kind} in ${room.id} blocks a door`);
          }
        }
      });
      it("never stacks furniture", () => {
        for (const { room, pieces } of plan.rooms.filter(({ room: { type } }) => type !== "kitchen")) {
          pieces.forEach((a, i) => pieces.slice(i + 1).forEach((b) => assert.ok(!overlaps(a.box, b.box), `${a.kind} and ${b.kind} in ${room.id}`)));
        }
      });
      it("names every room", () => {
        for (const { room, label } of plan.rooms) assert.ok(label || room.type === "yard", room.id);
      });
      it("gives each bedroom a bed", () => {
        for (const { room, pieces } of plan.rooms.filter(({ room: { type } }) => type === "bedroom")) {
          assert.ok(pieces.some(({ kind }) => kind === "bed" || kind === "sharedBed"), room.id);
        }
      });
    });
  }
}

it("measures the plot and the house", () => {
  const { chains } = planOf(sampleHouse, 0, [], false);
  assert.deepEqual(chains.filter(({ whole }) => whole).map(({ marks }) => marks), [[0, 7.6], [0, 13.7]]);
  for (const { marks } of chains) marks.slice(1).forEach((mark, i) => assert.ok(mark > marks[i]));
});

it("draws the car at true size, clear of the front door", () => {
  const { parked: [car], entrance } = planOf(sampleHouse, 0, ["sedan"], false);
  assert.ok(entrance);
  assert.deepEqual([car.w, car.h], [1.85, 4.7]);
  assert.ok(car.x + car.w < entrance.x);
  assert.equal(planOf(sampleHouse, 0, ["none"], false).parked.length, 0);
});

it("opens doors into the room they serve", () => {
  const door = planOf(sampleHouse, 0, [], false).openings.find(({ id }) => id === "d-parents");
  assert.equal(door?.inward, -1);
});
