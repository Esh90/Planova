import assert from "node:assert/strict";
import { it } from "node:test";
import { sampleBrief, samplePlot } from "@/core/fixtures";
import { findLayoutProblem } from "./validate";
import { layoutOptions } from "./layoutOptions";

for (const plot of [samplePlot, { ...samplePlot, width: 10.7, depth: 19.8 }]) {
  it(`offers three different sound plans for a ${plot.width} m plot, best first`, () => {
    const options = layoutOptions(plot, { ...sampleBrief, floors: undefined }, { year: 2026 });
    assert.equal(options.length, 3);
    assert.equal(new Set(options.map((o) => o.title + o.summary)).size, 3, options.map((o) => o.title).join(", "));
    for (const option of options) assert.equal(findLayoutProblem(option.house), null, option.id);
    assert.ok(options[0].score >= options[1].score && options[1].score >= options[2].score);
  });
}

it("shows the next best plans when asked for more", () => {
  const plot = { ...samplePlot, width: 10.7, depth: 19.8 };
  const first = layoutOptions(plot, sampleBrief, { year: 2026 });
  const more = layoutOptions(plot, sampleBrief, { year: 2026, page: 1 });
  assert.ok(more.every((o) => !first.some((f) => f.id === o.id)), "the next page repeats a plan");
});
