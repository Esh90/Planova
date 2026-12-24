import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type Brief, House } from "@/core/contracts";
import { sampleBrief, samplePlot } from "@/core/fixtures";
import { OUTSIDE, overlapArea, rectCenter, routeWaypoints, simulateWalk } from "@/core/geometry";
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
  "L-shaped with a garden": { ...sampleBrief, floors: undefined, bedrooms: 3, style: "modern", mustHaves: ["L-shaped house with a garden"] },
  "big back garden, front lawn": { ...sampleBrief, floors: undefined, bedrooms: 3, mustHaves: ["a big back garden", "a front lawn"] },
  "courtyard house": { ...sampleBrief, floors: undefined, bedrooms: 3, style: "classic", mustHaves: ["an open courtyard in the middle"] },
  "corner plot": { ...sampleBrief, floors: undefined, bedrooms: 3, mustHaves: ["it's a corner plot"] },
  "side entrance": { ...sampleBrief, floors: undefined, bedrooms: 2, mustHaves: ["a side entrance for the maid"] },
  "open plan": { ...sampleBrief, floors: undefined, bedrooms: 2, mustHaves: ["open plan living, no corridor"] },
  "open plan on a corner, two floors": { ...sampleBrief, bedrooms: 4, washrooms: 3, floors: 2, mustHaves: ["open plan", "corner plot"] },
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

describe("plan shapes", () => {
  const wide = PLOTS["35 x 65 ft"];

  it("builds an L-shaped plan with an open garden when asked", () => {
    const house = generateHouse(wide, BRIEFS["L-shaped with a garden"]);
    const garden = house.rooms.find((r) => r.id === "garden");
    assert.ok(garden && garden.type === "yard", "no garden");
    assert.ok(house.openings.some((o) => o.between.includes("garden")), "no way into the garden");
    assert.ok(house.openings.some((o) => o.id.endsWith("-garden") && o.kind === "window"), "no window onto the garden");
  });

  it("builds a courtyard with rooms in front of it and behind it", () => {
    const house = generateHouse(wide, BRIEFS["courtyard house"]);
    const court = house.rooms.find((r) => r.id === "courtyard");
    assert.ok(court, "no courtyard");
    const column = house.rooms.filter((r) => r.floor === 0 && r.x === court.x && r.id !== court.id && r.type !== "yard");
    assert.ok(column.some((r) => r.y + r.d <= court.y + 1e-6) && column.some((r) => r.y >= court.y + court.d - 1e-6));
  });

  it("never puts an upstairs room over open ground", () => {
    for (const brief of [BRIEFS["L-shaped with a garden"], BRIEFS["courtyard house"]]) {
      const house = generateHouse(wide, { ...brief, floors: 2, bedrooms: 4 });
      const open = house.rooms.filter((r) => r.type === "yard");
      for (const room of house.rooms.filter((r) => r.floor === 1 && r.type !== "terrace")) {
        for (const yard of open) assert.ok(overlapArea(room, yard) < 1e-6, `${room.id} hangs over ${yard.id}`);
      }
    }
  });
});

describe("more shapes and styles", () => {
  const wide = PLOTS["35 x 65 ft"];

  it("leaves a lawn across the back and a lawn beside the driveway", () => {
    const house = generateHouse(wide, BRIEFS["big back garden, front lawn"]);
    const back = house.rooms.find((r) => r.id === "yard");
    assert.equal(back?.label, "Back garden");
    assert.ok(back && back.d >= 3 && back.w === wide.width);
    const lawn = house.rooms.find((r) => r.id === "front-lawn");
    const porch = house.rooms.find((r) => r.id === "porch");
    assert.ok(lawn && porch && porch.x === lawn.w && porch.w >= 3.4, "driveway too narrow");
  });

  it("reads styles from the family's own words", () => {
    const style = (words: string) => generateHouse(wide, { ...sampleBrief, mustHaves: [words] }).finishes.style;
    assert.equal(style("Spanish style with a terracotta roof"), "mediterranean");
    assert.equal(style("industrial, exposed brick"), "industrial");
    assert.equal(style("a dark facade"), "contemporary-dark");
    assert.equal(style("nothing special"), sampleBrief.style);
  });

  it("keeps an L-shaped garden separate from a front lawn", () => {
    const house = generateHouse(wide, { ...sampleBrief, floors: undefined, mustHaves: ["front lawn only"] });
    assert.ok(house.rooms.some((r) => r.id === "front-lawn"));
    assert.ok(!house.rooms.some((r) => r.id === "garden"));
  });
});

describe("generateHouse choices", () => {
  it("gives different briefs different houses", () => {
    const shapes = Object.values(BRIEFS).map((brief) => {
      const house = generateHouse(PLOTS["35 x 65 ft"], brief);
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

describe("corner plots, side entrances and open plans", () => {
  const wide = PLOTS["35 x 65 ft"];

  it("leaves a side garden with a gate to the second street on a corner plot", () => {
    const house = generateHouse(wide, BRIEFS["corner plot"]);
    const side = house.rooms.find((r) => r.id === "side-garden");
    assert.ok(side && side.x + side.w === wide.width, "no side garden along the right edge");
    assert.ok(house.openings.some((o) => o.id === "gate-side" && o.between.includes(OUTSIDE)), "no side gate");
    assert.ok(house.openings.some((o) => o.id === "d-side"), "no side door into the house");
    assert.ok(house.templateId.includes("corner"));
  });

  it("runs a side passage from the porch to the back yard with a door into the house", () => {
    const house = generateHouse(samplePlot, BRIEFS["side entrance"]);
    const passage = house.rooms.find((r) => r.id === "side-passage");
    assert.ok(passage, "no side passage");
    const door = house.openings.find((o) => o.id === "d-side");
    assert.ok(door && door.between.includes("side-passage"));
    for (const room of house.rooms.filter((r) => r.floor === 0 && r.type !== "porch" && r.type !== "yard")) {
      assert.ok(room.x + room.w <= passage.x + 1e-6, `${room.id} spills into the passage`);
    }
  });

  it("puts an open dining space behind the lounge with every room off it", () => {
    const house = generateHouse(wide, BRIEFS["open plan"]);
    assert.ok(house.templateId.includes("open"), house.templateId);
    assert.ok(!house.rooms.some((r) => r.type === "hall" && r.floor === 0), "the open plan still has a hall");
    const dining = house.rooms.find((r) => r.id === "dining");
    assert.ok(dining);
    assert.ok(house.openings.some((o) => o.id === "o-dining" && o.kind === "open"));
    const row = house.rooms.filter((r) => r.floor === 0 && Math.abs(r.y - (dining.y + dining.d)) < 1e-6 && r.type !== "yard");
    assert.ok(row.length >= 3, "too few rooms in the back row");
    for (const room of row) assert.ok(house.openings.some((o) => o.between.includes(room.id) && o.between.includes("dining")), `${room.id} is not off the dining space`);
  });
});

describe("exactly what the family asked for", () => {
  // The larger plot fits everything; the 25 x 45 ft plot fits fewer, but never a shared washroom instead.
  for (const [plot, fits] of [[PLOTS["25 x 45 ft"], false], [PLOTS["35 x 65 ft"], true]] as const) {
    it(`gives bedrooms their own attached washrooms on a ${plot.width} m plot`, () => {
      const house = generateHouse(plot, { ...sampleBrief, people: [], bedrooms: 4, washrooms: 4, floors: 2, mustHaves: ["attached washroom for every bedroom"] });
      const bedrooms = house.rooms.filter((r) => r.type === "bedroom");
      const washrooms = house.rooms.filter((r) => r.type === "washroom");
      assert.equal(bedrooms.length, 4);
      assert.ok(washrooms.every((w) => w.id.startsWith("ensuite-")), "a shared washroom replaced an attached one");
      if (fits) assert.equal(washrooms.length, 4);
      assert.ok(house.rooms.some((r) => r.floor === 1), "two floors were asked for");
      for (const bath of washrooms) {
        const bed = house.rooms.find((r) => `ensuite-${r.id}` === bath.id);
        assert.ok(bed, `${bath.id} has no bedroom`);
        const doors = house.openings.filter((o) => o.kind !== "window" && o.between.includes(bath.id));
        assert.deepEqual(doors.map((o) => [...o.between].sort()), [[bath.id, bed.id].sort()], `${bath.id} must open only off ${bed.id}`);
      }
      assert.equal(findLayoutProblem(house), null);
      const reachable = reachableRooms(house);
      for (const room of house.rooms.filter((r) => r.type !== "terrace")) assert.ok(reachable.has(room.id), room.id);
    });
  }
});

describe("larger homes", () => {
  for (const floors of [3, 4]) {
    it(`builds ${floors} floors with a stair you can walk all the way up`, () => {
      const plot = PLOTS["35 x 65 ft"];
      const house = generateHouse(plot, { ...sampleBrief, people: [], bedrooms: 7, washrooms: 5, floors, mustHaves: [] });
      House.parse(house);
      assert.equal(Math.max(...house.rooms.map((r) => r.floor)) + 1, floors);
      assert.equal(findLayoutProblem(house), null);
      assert.equal(new Set(house.rooms.map((r) => r.id)).size, house.rooms.length, "room ids repeat");
      const reachable = reachableRooms(house);
      for (const room of house.rooms.filter((r) => r.type !== "terrace")) assert.ok(reachable.has(room.id), `${room.id} has no way in`);
      const top = house.rooms.filter((r) => r.floor === floors - 1 && r.type === "bedroom")[0];
      assert.ok(top, "no bedroom on the top floor");
      const points = routeWaypoints(house, OUTSIDE, top.id);
      assert.ok(points);
      const [x, y, z] = simulateWalk(house, points);
      const [cx, cy] = rectCenter(top);
      assert.ok(Math.hypot(x - cx, y - cy) < 0.2, `walk stopped at ${x.toFixed(2)}, ${y.toFixed(2)}`);
      assert.ok(Math.abs(z - top.floor * house.storeyHeight) < 0.1, `ended at height ${z.toFixed(2)}`);
    });
  }

  it("fits 7 bedrooms when asked, not just 5", () => {
    const house = generateHouse(PLOTS["35 x 65 ft"], { ...sampleBrief, people: [], bedrooms: 7, washrooms: 4, floors: 3, mustHaves: [] });
    assert.equal(house.rooms.filter((r) => r.type === "bedroom").length, 7);
  });
});
