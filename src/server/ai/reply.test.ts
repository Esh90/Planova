import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { sampleBrief, sampleHouse, sampleNeighbours } from "@/core/fixtures";
import { BriefUpdate, type ChatEvent, type ChatRequest } from "./protocol";
import { type AiProvider, configuredProviders } from "./providers";
import { streamReply } from "./reply";

type StreamResult = Awaited<ReturnType<MockLanguageModelV4["doStream"]>>;
type Chunk = StreamResult["stream"] extends ReadableStream<infer T> ? T : never;

const finish = (reason: "stop" | "tool-calls"): Chunk => ({
  type: "finish", finishReason: { unified: reason, raw: reason },
  usage: {
    inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 },
  },
});
const says = (text: string): Chunk[] => [
  { type: "text-start", id: "t" }, { type: "text-delta", id: "t", delta: text }, { type: "text-end", id: "t" },
];
const calls = (toolName: string, input: unknown): Chunk => ({ type: "tool-call", toolCallId: toolName, toolName, input: JSON.stringify(input) });

const provider = (id: string, ...turns: Chunk[][]): AiProvider & { model: MockLanguageModelV4 } => {
  let turn = 0;
  return { id, model: new MockLanguageModelV4({ doStream: async () => ({ stream: simulateReadableStream({ chunks: turns[turn++] ?? [] }) }) }) };
};
const broken: AiProvider = { id: "broken", model: new MockLanguageModelV4({ doStream: async () => { throw new Error("no credit"); } }) };

const request: ChatRequest = {
  messages: [{ role: "assistant", text: "Hello" }, { role: "user", text: "Hi" }], brief: sampleBrief, house: sampleHouse, neighbours: sampleNeighbours,
};

async function run(providers: AiProvider[], asked: ChatRequest = request) {
  const events: ChatEvent[] = [];
  const stream = await streamReply(asked, providers, (event) => events.push(event));
  let text = "";
  await stream?.pipeTo(new WritableStream({ write: (part) => { if (part.type === "text-delta") text += part.text; } }));
  return { answered: stream !== null, text, events };
}

describe("streamReply", () => {
  it("moves to the next provider when one fails", async () => {
    const { text } = await run([broken, provider("backup", [...says("Hello there"), finish("stop")])]);
    assert.equal(text, "Hello there");
  });

  it("reports when nobody answers", async () => {
    assert.equal((await run([broken])).answered, false);
    assert.equal((await run([])).answered, false);
  });

  it("before a plan, saves the brief and stops after one call when the question is already asked", async () => {
    const model = provider("a", [...says("How many cars?"), calls("updateBrief", { update: { bedrooms: 2 }, nextTopic: "cars" }), finish("tool-calls")]);
    const { events } = await run([model], { ...request, house: null });
    assert.deepEqual(events, [{ type: "data-brief", data: { update: { bedrooms: 2 }, nextTopic: "cars" } }]);
    assert.equal(model.model.doStreamCalls.length, 1);
  });

  it("with a plan, waits for the redrawn plan before answering, and drops words written before it", async () => {
    const save = calls("updateBrief", { update: { mustHaves: ["prayer room", "small gym"] } });
    const model = provider("a", [...says("Done, both added!"), save, finish("tool-calls")], [...says("The prayer room and the gym are on the ground floor."), finish("stop")]);
    const { text } = await run([model]);
    assert.equal(model.model.doStreamCalls.length, 2);
    assert.equal(text, "The prayer room and the gym are on the ground floor.");
  });

  it("asks for another turn when no question was asked", async () => {
    const save = calls("updateBrief", { update: { bedrooms: 2 } });
    const model = provider("a", [...says("Noted."), save, finish("tool-calls")], [...says("How many cars?"), finish("stop")]);
    await run([model]);
    assert.equal(model.model.doStreamCalls.length, 2);
  });

  it("sends only edits that the geometry code accepts", async () => {
    const edit = (toRoomId: string) => calls("editHouse", { reason: "privacy", ops: [{ op: "moveDoor", openingId: "d-wash", toRoomId }] });
    const good = await run([provider("a", [edit("hall"), finish("tool-calls")], [...says("Done"), finish("stop")])]);
    assert.equal(good.events[0]?.type, "data-patch");
    const bad = await run([provider("a", [edit("bed-parents"), finish("tool-calls")], [...says("Sorry"), finish("stop")])]);
    assert.deepEqual(bad.events, []);
    assert.equal(bad.text, "Sorry");
  });
});

it("uses only providers with a key, in the chosen order", () => {
  const ids = configuredProviders({ AI_PROVIDER_ORDER: "groq, google,unknown,anthropic", GROQ_API_KEY: "x", ANTHROPIC_API_KEY: "x" }).map(({ id }) => id);
  assert.deepEqual(ids, ["groq", "anthropic"]);
});

it("does not add empty lists to a partial brief", () => {
  assert.deepEqual(BriefUpdate.parse({ bedrooms: 3 }), { bedrooms: 3 });
});
