import assert from "node:assert/strict";
import { it } from "node:test";
import { parseCoordinates } from "./geocode";

it("reads coordinates and ignores ordinary addresses", () => {
  assert.deepEqual(parseCoordinates("33.6495, 72.9968")?.position, [72.9968, 33.6495]);
  assert.equal(parseCoordinates("10 Main Street, 5"), null);
  assert.equal(parseCoordinates("95, 10"), null);
});
