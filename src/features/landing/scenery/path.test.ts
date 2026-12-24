import assert from "node:assert/strict";
import { it } from "node:test";
import { cameraAt, partOfLine, presence, type Stop } from "./path";

const STOPS: Stop[] = [
  { at: 0.1, center: [73, 33], zoom: 12, pitch: 70, bearing: 0 },
  { at: 0.9, center: [74, 34], zoom: 18, pitch: 0, bearing: 60 },
];

it("starts and ends exactly at the camera stops and only moves closer between them", () => {
  assert.equal(cameraAt(STOPS, 0).zoom, 12);
  assert.deepEqual(cameraAt(STOPS, 1).center, [74, 34]);
  const zooms = Array.from({ length: 21 }, (_, i) => cameraAt(STOPS, i / 20).zoom);
  zooms.slice(1).forEach((zoom, i) => assert.ok(zoom >= zooms[i]));
  const nearEnd = cameraAt(STOPS, 0.8999);
  assert.ok(Math.abs(nearEnd.center[0] - 74) < 0.001 && Math.abs(nearEnd.zoom - 18) < 0.001);
});

it("draws part of a line and fades words in and out", () => {
  const line: [number, number][] = [[0, 0], [2, 0], [2, 2]];
  assert.deepEqual(partOfLine(line, 0.25), [[0, 0], [1, 0]]);
  assert.deepEqual(partOfLine(line, 1), line);
  assert.equal(presence(0.5, 0.4, 0.6), 1);
  assert.equal(presence(0.9, 0.4, 0.6), 0);
});
