import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleHouse } from "@/core/fixtures";
import { backToFront, type Box, wallBoxes } from "./boxes";

const overlap = (a: [number, number], b: [number, number]) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);

it("builds walls that never overlap and leaves doorways open", () => {
  const walls = wallBoxes(sampleHouse);
  walls.forEach((a, i) => walls.slice(i + 1).forEach((b) =>
    assert.ok(Math.min(overlap(a.x, b.x), overlap(a.y, b.y), overlap(a.z, b.z)) < 0.002)));
  for (const { kind, center: [x, y] } of sampleHouse.openings) {
    const inWall = walls.some((wall) => x > wall.x[0] && x < wall.x[1] && y > wall.y[0] && y < wall.y[1]);
    assert.equal(inWall, kind === "window");
  }
});

it("draws far boxes before near ones", () => {
  const box = (x: number, y: number): Box => ({ x: [x, x + 1], y: [y, y + 1], z: [0, 1], tone: "wall" });
  const near = box(0, 0), middle = box(0, 2), far = box(3, 3);
  assert.deepEqual(backToFront([near, far, middle]), [far, middle, near]);
});
