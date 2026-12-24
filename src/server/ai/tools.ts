import { tool } from "ai";
import { z } from "zod";
import { type Brief, type House, HousePatch, type Neighbour, TestId } from "@/core/contracts";
import { runTests } from "@/core/family-tests";
import { applyPatch } from "@/core/layout/applyPatch";
import { BriefUpdate, type ChatEvent, Topic } from "./protocol";

export interface ToolSession {
  brief: Brief;
  house: House | null;
  neighbours: Neighbour[];
  emit: (event: ChatEvent) => void;
}

const MAX_REJECTIONS = 2;

export const testsFor = (house: House | null, brief: Brief, neighbours: Neighbour[]) =>
  house ? runTests(house, { neighbours, brief, date: new Date() }) : [];

/** The only ways the AI can change anything. Every input is checked by Zod, and every edit by the geometry code. */
export function createTools({ brief, house: initialHouse, neighbours, emit }: ToolSession) {
  let house = initialHouse;
  let rejections = 0;

  return {
    updateBrief: tool({
      description: "Save what the user said about their family and house. Send only new or changed fields.",
      inputSchema: z.object({
        update: BriefUpdate,
        nextTopic: Topic.optional().describe("Topic of the question you ask in this same reply"),
      }),
      execute: async (data) => {
        emit({ type: "data-brief", data });
        return { saved: true };
      },
    }),
    readyToDraw: tool({
      description: "Show the user the button that draws their floor plan.",
      inputSchema: z.object({}),
      execute: async () => {
        emit({ type: "data-ready", data: {} });
        return { shown: true };
      },
    }),
    editHouse: tool({
      description: "Change the house that is already drawn. The change is measured first and may be rejected.",
      inputSchema: HousePatch,
      execute: async (patch) => {
        if (!house) return { applied: false, reason: "There is no house yet. Draw the floor plan first." };
        const result = applyPatch(house, patch);
        if (!result.ok) {
          rejections += 1;
          return { applied: false, reason: result.error.message, mayRetry: rejections < MAX_REJECTIONS };
        }
        house = result.value;
        emit({ type: "data-patch", data: patch });
        return { applied: true, tests: testsFor(house, brief, neighbours).map(({ status, title }) => ({ status, title })) };
      },
    }),
    explainTest: tool({
      description: "Get the measured result of one family test, to explain it in simple words.",
      inputSchema: z.object({ testId: TestId }),
      execute: async ({ testId }) => {
        const result = testsFor(house, brief, neighbours).find((test) => test.testId === testId);
        return result
          ? { status: result.status, title: result.title, detail: result.detail, measured: result.measured }
          : { status: "not-run" };
      },
    }),
  };
}

/** Results of these tools must be put into words, so the model gets another turn after them. */
const NEEDS_ANSWER = new Set<string>(["editHouse", "explainTest"]);
export const needsAnswer = (toolName: string): boolean => NEEDS_ANSWER.has(toolName);
