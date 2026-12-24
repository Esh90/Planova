import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Brief, House } from "@/core/contracts";
import { sampleBrief, samplePlot } from "@/core/fixtures";
import { OUTSIDE, rectCenter, routeWaypoints, simulateWalk } from "@/core/geometry";
import { generateHouse } from "./generateHouse";
import { findLayoutProblem, isTooSmall, reachableRooms } from "./validate";

const PLOTS = {
  "25 x 45 ft": samplePlot,
  "35 x 65 ft": { ...samplePlot, width: 10.7, depth: 19.8 },
  "20 x 40 ft": { ...samplePlot, width: 6.1, depth: 12.2 },
};

const BRIEFS: Record<string, Brief> = {
  sample: sampleBrief,
  "big family on two floors": { ...sampleBrief, bedrooms: 4, washrooms: 3, floors: 2 },
  "grandfather and a prayer room": {
    ...sampleBrief, people: [{ name: "Dada", role: "elder" }, ...sampleBrief.people], bedrooms: 3, washrooms: 2, floors: undefined,
    mustHaves: ["prayer room"],
  },
  "couple, closed kitchen, no car": { people: [], bedrooms: 1, cars: ["none"], kitchenStyle: "closed", style: "modern", mustHaves: [] },
};

for (const [plotName, plot] of Object.entries(PLOTS)) {
  for (const [briefName, brief] of Object.entries(BRIEFS)) {
    describe(`${briefName} on a ${plotName} plot`, () => {
      const house = generateHouse(plot, brief);

      it("is a valid, sound plan", () => {
        House.parse(house);
        assert.equal(findLayoutProblem(house), null);
        house.rooms.forEach((room) => assert.ok(!isTooSmall(room), `${room.id} is too small`));
      });

      it("lets you walk from the gate into every room", () => {
        const reachable = reachableRooms(house);
        for (const room of house.rooms.filter((r) => r.type !== "terrace")) {
          assert.ok(reachable.has(room.id), `${room.id} has no way in`);
          const points = routeWaypoints(house, OUTSIDE, room.id);
          assert.ok(points);
          const [x, y] = simulateWalk(house, points);
          const [cx, cy] = rectCenter(room);
          assert.ok(Math.hypot(x - cx, y - cy) < 0.15, `walk to ${room.id} stopped at ${x.toFixed(2)}, ${y.toFixed(2)}`);
        }
      });
    });
  }
}

describe("generateHouse choices", () => {
  it("gives different briefs different houses", () => {
    const shapes = Object.values(BRIEFS).map((brief) => {
      const house = generateHouse(PLOTS["25 x 45 ft"], brief);
      return `${house.templateId}:${house.rooms.map((r) => `${r.type}${r.floor}`).sort().join(",")}`;
    });
    assert.equal(new Set(shapes).size, shapes.length);
  });

  it("uses three templates across plots and briefs", () => {
    const templates = new Set(Object.values(PLOTS).flatMap((plot) => Object.values(BRIEFS).map((brief) => generateHouse(plot, brief).templateId)));
    for (const id of ["narrow-single", "narrow-double", "wide-single"]) assert.ok(templates.has(id), id);
  });

  it("keeps the elder's bedroom on the ground floor", () => {
    const house = generateHouse(PLOTS["25 x 45 ft"], { ...BRIEFS["grandfather and a prayer room"], floors: 2 });
    assert.equal(house.rooms.find((r) => r.ownerName === "Dada")?.floor, 0);
  });

  it("builds two floors when asked", () => {
    const house = generateHouse(PLOTS["35 x 65 ft"], BRIEFS["big family on two floors"]);
    assert.ok(house.rooms.some((r) => r.floor === 1));
    assert.equal(house.rooms.filter((r) => r.type === "bedroom").length, 4);
  });

  it("names bedrooms after the family", () => {
    const house = generateHouse(samplePlot, sampleBrief);
    assert.ok(house.rooms.some((r) => r.label === "Parents' bedroom"));
    assert.ok(house.rooms.some((r) => r.label === "Sister's bedroom"));
  });
});
