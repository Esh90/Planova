import assert from "node:assert/strict";
import { it } from "node:test";
import type { Brief } from "@/core/contracts";
import { completeBrief, settledFacts } from "./briefFacts";
import { nextOpenTopic } from "./questions";

const empty: Brief = { people: [], mustHaves: [] };

it("keeps what the user said, fills the gaps and marks assumptions", () => {
  const brief: Brief = { ...empty, bedrooms: 4, cars: [], floors: undefined };
  const full = completeBrief(brief);
  assert.equal(full.bedrooms, 4);
  assert.deepEqual(full.cars, []);
  // Floors stay open unless chosen, so the plan can add one to fit the rooms asked for.
  assert.equal(full.floors, undefined);
  const facts = settledFacts(brief);
  assert.equal(facts.find(({ key }) => key === "bedrooms")?.assumed, false);
  assert.equal(facts.find(({ key }) => key === "floors")?.assumed, true);
  assert.equal(facts.find(({ key }) => key === "cars")?.value, "No car");
});

it("asks only for what is missing", () => {
  assert.equal(nextOpenTopic(empty), "people");
  assert.equal(nextOpenTopic({ ...completeBrief(empty), people: [{ name: "You", role: "adult" }] }), "floors", "only the floors, left open on purpose");
  assert.equal(nextOpenTopic({ ...completeBrief(empty), floors: 1, people: [{ name: "You", role: "adult" }] }), "ready");
});
