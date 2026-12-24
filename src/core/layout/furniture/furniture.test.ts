import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { House } from "@/core/contracts";
import { sampleBrief, sampleHouse, sampleHouseUpstairs, samplePlot } from "@/core/fixtures";
import { GEOMETRY_TOLERANCE, overlapArea } from "@/core/geometry";
import { generateHouse } from "../generateHouse";
import { DOOR_CLEARANCE_DEPTH } from "./catalog";
import { placeFurniture } from "./index";
import { wallOf, zoneInFront } from "./space";

const HOUSES: House[] = [
  sampleHouse,
  sampleHouseUpstairs,
  generateHouse(samplePlot, sampleBrief),
  generateHouse({ ...samplePlot, width: 10.7, depth: 19.8 }, { ...sampleBrief, bedrooms: 4, washrooms: 3, floors: 2 }),
];

for (const house of HOUSES) {
  describe(`furniture in ${house.id}`, () => {
    const items = placeFurniture(house);

    it("keeps every doorway clear", () => {
      for (const item of items) {
        const room = house.rooms.find((r) => r.id === item.roomId)!;
        for (const opening of house.openings.filter((o) => o.kind !== "window" && o.floor === room.floor && o.between.includes(room.id))) {
          const wall = wallOf(room, opening);
          if (!wall) continue;
          // The exact doorway strip, with no extra side margin: nothing at all may stand in it.
          const zone = zoneInFront(room, opening, wall, DOOR_CLEARANCE_DEPTH, 0);
          assert.ok(overlapArea(item, zone) < GEOMETRY_TOLERANCE, `${item.id} blocks ${opening.id}`);
        }
      }
    });

    it("keeps every piece inside its room and apart from the others", () => {
      for (const item of items) {
        const room = house.rooms.find((r) => r.id === item.roomId)!;
        assert.ok(item.x >= room.x && item.y >= room.y && item.x + item.w <= room.x + room.w && item.y + item.d <= room.y + room.d, item.id);
      }
      items.forEach((a, i) => items.slice(i + 1).filter((b) => b.floor === a.floor).forEach((b) => {
        assert.ok(overlapArea(a, b) < GEOMETRY_TOLERANCE, `${a.id} overlaps ${b.id}`);
      }));
    });

    it("gives every bedroom a bed", () => {
      for (const room of house.rooms.filter((r) => r.type === "bedroom")) {
        assert.ok(items.some((item) => item.roomId === room.id && item.kind.endsWith("Bed")), `${room.id} has no bed`);
      }
    });
  });
}
