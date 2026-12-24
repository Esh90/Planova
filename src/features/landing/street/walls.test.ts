import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleHouse } from "@/core/fixtures";
import { wallsOf } from "./walls";

const overlap = (a: [number, number], b: [number, number]) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);

it("builds walls that never overlap and leaves doorways open", () => {
  const walls = wallsOf(sampleHouse);
  walls.forEach((a, i) => walls.slice(i + 1).forEach((b) => assert.ok(Math.min(overlap(a.x, b.x), overlap(a.y, b.y)) < 0.002)));
  for (const { kind, center: [x, y] } of sampleHouse.openings) {
    const inWall = walls.some((wall) => x > wall.x[0] && x < wall.x[1] && y > wall.y[0] && y < wall.y[1]);
    assert.equal(inWall, kind === "window");
  }
});
