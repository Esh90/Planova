import { tool } from "ai";
import { z } from "zod";
import { type Brief, type House, HousePatch, type Neighbour, RoomType, Side, TestId } from "@/core/contracts";
import { runTests } from "@/core/family-tests";
import { applyPatch } from "@/core/layout/applyPatch";
import { generateHouse } from "@/core/layout/generateHouse";
import { extraId, programFor } from "@/core/layout/program";
import { SPARE_ROOM, SPARE_SPACE } from "@/core/layout/stacks";
import { completeBrief } from "@/features/chat/briefFacts";
import { shortfalls } from "@/features/plan2d/planWishes";
import { addRoomNear, growAsMuchAsFits, sizeChanges } from "@/core/layout/solve";
import { BriefUpdate, type ChatEvent, Topic } from "./protocol";

export interface ToolSession {
  brief: Brief;
  house: House | null;
  neighbours: Neighbour[];
  emit: (event: ChatEvent) => void;
}

/** A refused change is tried again in other ways this many times before the family is asked to choose. */
const MAX_REJECTIONS = 5;
const FLOOR_NAMES = ["ground floor", "first floor", "second floor", "third floor"];
const floorName = (floor: number) => FLOOR_NAMES[floor] ?? `floor ${floor}`;

export const testsFor = (house: House | null, brief: Brief, neighbours: Neighbour[]) =>
  house ? runTests(house, { neighbours, brief, date: new Date() }) : [];

/** The only ways the AI can change anything. Every input is checked by Zod, and every edit by the geometry code. */
export function createTools({ brief, house: initialHouse, neighbours, emit }: ToolSession) {
  let house = initialHouse;
  // The answers as they stand, so a redraw in the middle of a reply uses everything said so far.
  let answers = brief;
  let rejections = 0;

  /** Applies operations a search found, tells the browser, and says what changed. */
  const apply = (ops: HousePatch["ops"], reason: string) => {
    if (!house) return { applied: false, reason: "There is no house yet." };
    const result = applyPatch(house, { reason, ops });
    if (!result.ok) return { applied: false, reason: result.error.message };
    const before = house;
    house = result.value;
    emit({ type: "data-patch", data: { reason, ops } });
    return { applied: true, changed: sizeChanges(before, house), tests: testsFor(house, brief, neighbours).map(({ status, title }) => ({ status, title })) };
  };

  return {
    updateBrief: tool({
      description: "Save what the user said about their family and house. Send only new or changed fields.",
      inputSchema: z.object({
        update: BriefUpdate,
        nextTopic: Topic.optional().describe("Topic of the question you ask in this same reply"),
      }),
      execute: async (data) => {
        emit({ type: "data-brief", data });
        const changesHouse = Object.keys(data.update).some((key) => key !== "guestsVisitOften");
        if (!house || !changesHouse) return { saved: true };
        // The plan is redrawn from the answers, exactly as the browser does, so the reply can say what it holds.
        answers = { ...answers, ...data.update };
        const full = completeBrief(answers);
        house = generateHouse(house.plot, full);
        const asked = programFor(full).extras;
        const has = (kind: (typeof asked)[number]["kind"]) => house?.rooms.some((room) => room.id === extraId(kind)) ?? false;
        return {
          saved: true, redrawn: true,
          floors: Math.max(...house.rooms.map((room) => room.floor)) + 1,
          terraceUpstairs: house.rooms.some((room) => room.type === "terrace" && room.floor >= 1),
          askedRoomsInPlan: asked.filter(({ kind }) => has(kind)).map(({ kind, label }) => `${label}, ${floorName(house?.rooms.find((room) => room.id === extraId(kind))?.floor ?? 0)}`),
          couldNotFit: shortfalls(full, house),
          spare: house.rooms.filter((room) => room.label === SPARE_ROOM || room.label === SPARE_SPACE)
            .map((room) => `${room.label}, ${floorName(room.floor)}, ${room.w.toFixed(1)} × ${room.d.toFixed(1)} m`),
        };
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
      description: "Change the house that is already drawn: resize, split, change or add rooms, move doors and windows, screens and finishes. Several operations in one call are applied together. The change is measured first and may be rejected with the reason.",
      inputSchema: HousePatch,
      execute: async (patch) => {
        if (!house) return { applied: false, reason: "There is no house yet. Draw the floor plan first." };
        const result = applyPatch(house, patch);
        if (!result.ok) {
          rejections += 1;
          return {
            applied: false, reason: result.error.message, mayRetry: rejections < MAX_REJECTIONS,
            ...(rejections < MAX_REJECTIONS && { next: "Try another way now: take the space from a different room, grow the blocking room into the next one first in the same change, split a roomy room, or change a room in place." }),
          };
        }
        house = result.value;
        emit({ type: "data-patch", data: patch });
        return { applied: true, tests: testsFor(house, brief, neighbours).map(({ status, title }) => ({ status, title })) };
      },
    }),
    growRoom: tool({
      description: "Make a room bigger towards one side by some metres, such as a deeper porch for a car. Finds and applies the way that fits, pushing the walls of the rooms behind if needed.",
      inputSchema: z.object({ roomId: z.string(), side: Side, metres: z.number().positive().max(10) }),
      execute: async ({ roomId, side, metres }) => {
        if (!house) return { applied: false, reason: "There is no house yet. Draw the floor plan first." };
        const found = growAsMuchAsFits(house, roomId, side, metres);
        if (!("ops" in found)) return { applied: false, reason: found.reason };
        const result = apply(found.ops, `Grow ${roomId} ${found.grew} m to the ${side}`);
        // Short of the full amount, the most that fits is applied, and the assistant must say so.
        return found.grew < metres ? { ...result, grewOnly: found.grew, asked: metres } : result;
      },
    }),
    addRoomNear: tool({
      description: "Add a new room, such as a dirty kitchen, as close as possible to where the user wants it: next to a room and on a side (back means behind it). Finds and applies the best place that fits, on the ground floor first.",
      inputSchema: z.object({ type: RoomType, label: z.string(), nextToRoomId: z.string().optional(), side: Side.optional() }),
      execute: async ({ type, label, nextToRoomId, side }) => {
        if (!house) return { applied: false, reason: "There is no house yet. Draw the floor plan first." };
        const found = addRoomNear(house, { type, label, nextToId: nextToRoomId, side });
        return "ops" in found ? { ...apply(found.ops, `Add ${label}`), placed: found.where } : { applied: false, reason: found.reason };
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
const NEEDS_ANSWER = new Set<string>(["editHouse", "growRoom", "addRoomNear", "explainTest"]);
/** Once a plan is drawn, saving answers redraws it, so the reply must wait to say what the new plan holds. */
export const needsAnswer = (toolName: string, hasHouse = false): boolean => NEEDS_ANSWER.has(toolName) || (hasHouse && toolName === "updateBrief");
