import assert from "node:assert/strict";
import { it } from "node:test";
import { lengthLabel } from "./measure";

it("shows lengths in metres and in feet and inches, carrying 12 inches into a foot", () => {
  assert.equal(lengthLabel(7.62), "7.62 m · 25 ft 0 in");
  assert.equal(lengthLabel(1), "1.00 m · 3 ft 3 in");
  assert.equal(lengthLabel(0.3), "0.30 m · 1 ft 0 in");
});
