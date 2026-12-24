import assert from "node:assert/strict";
import { it } from "node:test";
import { addMessage, EMPTY, wordsOf } from "./transcript";

const results = (transcript: string, is_final: boolean) => JSON.stringify({ type: "Results", is_final, channel: { alternatives: [{ transcript }] } });

it("replaces live words, keeps settled ones and notices the end", () => {
  let state = addMessage(EMPTY, results("two bed", false));
  state = addMessage(state, results("Two bedrooms", true));
  state = addMessage(state, results("and a", false));
  assert.equal(wordsOf(state), "Two bedrooms and a");
  state = addMessage(state, results("and a sedan.", true));
  assert.equal(wordsOf(state), "Two bedrooms and a sedan.");
  assert.equal(state.ended, false);
  assert.equal(addMessage(state, JSON.stringify({ type: "UtteranceEnd", last_word_end: 2.1 })).ended, true);
});

it("ignores repeated pauses, silence and unknown messages", () => {
  assert.equal(addMessage(EMPTY, JSON.stringify({ type: "UtteranceEnd", last_word_end: 1 })).ended, false);
  assert.deepEqual(addMessage(EMPTY, JSON.stringify({ type: "Metadata" })), EMPTY);
  assert.deepEqual(addMessage(EMPTY, "not json"), EMPTY);
});
