import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sampleHouse, sampleHouseUpstairs } from "@/core/fixtures";
import { GATE_ID, OUTSIDE, ROOF, allOpenings, buildWalls, openingsInWall, planToWorld, worldToPlan, wallsOnFloor } from "@/core/geometry";

const EPSILON = 1e-6;
const lineOf = (wall: { floor: number; axis: string; at: number }) => `${wall.floor}:${wall.axis}:${wall.at.toFixed(3)}`;

for (const house of [sampleHouse, sampleHouseUpstairs]) {
  describe(`walls of ${house.id}`, () => {
    const walls = buildWalls(house);

    it("never draws the same stretch of wall twice", () => {
      walls.forEach((a, i) => walls.slice(i + 1).filter((b) => lineOf(a) === lineOf(b)).forEach((b) => {
        const overlap = Math.min(a.to, b.to) - Math.max(a.from, b.from);
        assert.ok(overlap < EPSILON, `${a.id} overlaps ${b.id}`);
      }));
    });

    it("puts every door and window in a wall", () => {
      for (const opening of allOpenings(house)) {
        const hosts = walls.filter((wall) => openingsInWall(wall, [opening]).length > 0);
        assert.equal(hosts.length, 1, `${opening.id} sits in ${hosts.length} walls`);
      }
    });

    it("keeps every wall a positive length", () => {
      walls.forEach((wall) => assert.ok(wall.to - wall.from > EPSILON, wall.id));
    });
  });
}

describe("sample house walls", () => {
  const ground = wallsOnFloor(sampleHouse, 0);
  const on = (axis: "x" | "y", at: number) => ground.filter((wall) => wall.axis === axis && Math.abs(wall.at - at) < EPSILON);

  it("merges the shared front wall into one exterior run", () => {
    const front = on("x", 3.9);
    assert.equal(front.length, 1);
    assert.equal(front[0].kind, "exterior");
    assert.deepEqual([front[0].from, front[0].to], [0, 7.6]);
    assert.deepEqual(front[0].spans.map((span) => span.sides[1]), ["guest-lounge", "lounge"]);
  });

  it("draws one interior wall between neighbouring rooms", () => {
    const middle = on("y", 3.5);
    assert.equal(middle.length, 1);
    assert.equal(middle[0].kind, "interior");
    assert.deepEqual(middle[0].spans.map((span) => span.sides), [
      ["guest-lounge", "lounge"], ["washroom", "lounge"], ["washroom", "hall"], ["bed-sister", "hall"], ["bed-sister", "bed-parents"],
    ]);
  });

  it("uses low boundary walls around the porch and yard, with a street gate", () => {
    const left = on("y", 0);
    assert.deepEqual(left.map((wall) => wall.kind), ["boundary", "exterior", "boundary"]);
    assert.equal(left[1].spans[0].sides[0], OUTSIDE);
    const gate = allOpenings(sampleHouse).find((opening) => opening.id === GATE_ID);
    assert.ok(gate);
    assert.equal(openingsInWall(on("x", 0)[0], [gate]).length, 1);
  });

  it("adds roof parapets above rooms with nothing on top", () => {
    const roof = wallsOnFloor(sampleHouse, 1);
    assert.ok(roof.length > 0);
    assert.ok(roof.every((wall) => wall.kind === "parapet"));
  });
});

describe("upstairs walls", () => {
  const upper = wallsOnFloor(sampleHouseUpstairs, 1);

  it("walls the upstairs bedroom against the roof and parapets the terrace", () => {
    const back = upper.find((wall) => wall.axis === "x" && Math.abs(wall.at - 8.0) < EPSILON && wall.from < 1);
    assert.equal(back?.kind, "exterior");
    assert.deepEqual(back?.spans[0].sides, ["bed-upper", ROOF]);
    const side = upper.filter((wall) => wall.axis === "y" && Math.abs(wall.at - 7.6) < EPSILON);
    assert.deepEqual(side.map((wall) => wall.kind), ["parapet"]);
  });
});

it("maps plan coordinates to three.js and back", () => {
  assert.deepEqual(planToWorld([1, 2, 3]), [1, 3, -2]);
  assert.deepEqual(worldToPlan(planToWorld([1, 2, 3])), [1, 2, 3]);
});
