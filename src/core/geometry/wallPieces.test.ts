import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sampleHouse } from "@/core/fixtures";
import { BOUNDARY_WALL_HEIGHT, WALL_THICKNESS, buildWallPieces, buildWalls, splitWall } from "@/core/geometry";

const EPSILON = 1e-6;

describe("wall pieces", () => {
  const walls = buildWalls(sampleHouse);
  const front = walls.find((wall) => wall.floor === 0 && wall.axis === "x" && Math.abs(wall.at - 3.9) < EPSILON);
  assert.ok(front);

  it("leaves a full-height gap for the main door and a sill and lintel for windows", () => {
    const pieces = splitWall(front, sampleHouse.openings, sampleHouse.storeyHeight);
    const door = pieces.filter((piece) => Math.abs(piece.from - 4.0) < EPSILON && Math.abs(piece.to - 4.9) < EPSILON);
    assert.deepEqual(door.map((piece) => [piece.bottom, piece.top]), [[2.2, 3.2]]);
    const window = pieces.filter((piece) => Math.abs(piece.from - 0.8) < EPSILON);
    assert.deepEqual(window.map((piece) => [piece.bottom, piece.top]), [[0, 0.75], [2.35, 3.2]]);
  });

  it("covers the whole wall length with solid pieces or openings", () => {
    const pieces = splitWall(front, sampleHouse.openings, sampleHouse.storeyHeight);
    const lowest = pieces.filter((piece) => piece.bottom === 0);
    const covered = lowest.reduce((sum, piece) => sum + piece.to - piece.from, 0);
    assert.ok(Math.abs(covered + 0.9 - 7.6) < EPSILON);
  });

  it("closes corners: walls along x grow and walls along y shrink by half a thickness", () => {
    const pieces = buildWallPieces(sampleHouse);
    const frontRun = pieces.filter((piece) => piece.wallId === front.id);
    assert.ok(frontRun.some((piece) => Math.abs(piece.from + WALL_THICKNESS / 2) < EPSILON));
    const side = pieces.find((piece) => piece.floor === 0 && piece.axis === "y" && piece.at === 0 && piece.kind === "exterior");
    assert.ok(side && Math.abs(side.from - (3.9 + WALL_THICKNESS / 2)) < EPSILON);
  });

  it("keeps the porch gate open to the top of the boundary wall", () => {
    const street = buildWallPieces(sampleHouse).filter((piece) => piece.axis === "x" && piece.at === 0);
    assert.equal(street.length, 2);
    assert.ok(street.every((piece) => piece.top === BOUNDARY_WALL_HEIGHT));
  });
});
