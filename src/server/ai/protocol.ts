import type { UIMessage } from "ai";
import { z } from "zod";
import { Brief, CarModel, House, type HousePatch, Neighbour, PersonRole, Plot } from "@/core/contracts";

/** What the browser and /api/chat send each other. Safe to import on both sides. */
export const MAX_MESSAGE_LENGTH = 1000;
const MAX_REPLY_LENGTH = 4000;
const MAX_MESSAGES = 60;
const MAX_NEIGHBOURS = 80;
const MAX_ROOMS = 40;
const MAX_OPENINGS = 100;

/** Every field is optional and has no default, so an update never clears something the user already said. */
export const BriefUpdate = Brief.extend({
  people: z.array(z.object({ name: z.string().max(40), role: PersonRole })).max(15),
  mustHaves: z.array(z.string().max(80)).max(10),
  cars: z.array(CarModel).max(4),
  bedrooms: Brief.shape.bedrooms.unwrap().describe("Number of bedrooms, only if the user said it"),
  washrooms: Brief.shape.washrooms.unwrap().describe("Number of washrooms or bathrooms, only if the user said it. Never the bedroom count"),
}).partial();
export type BriefUpdate = z.infer<typeof BriefUpdate>;

/** The question the assistant is asking, so the chat can offer matching quick replies. */
export const Topic = z.enum(["people", "bedrooms", "washrooms", "floors", "cars", "guests", "guestLounge", "kitchen", "style", "ready"]);
export type Topic = z.infer<typeof Topic>;

export const ChatRequest = z.object({
  messages: z.array(z.discriminatedUnion("role", [
    z.object({ role: z.literal("user"), text: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH) }),
    z.object({ role: z.literal("assistant"), text: z.string().max(MAX_REPLY_LENGTH) }),
  ])).min(1).max(MAX_MESSAGES),
  brief: Brief,
  house: House.extend({ rooms: House.shape.rooms.max(MAX_ROOMS), openings: House.shape.openings.max(MAX_OPENINGS) }).nullable(),
  neighbours: z.array(Neighbour).max(MAX_NEIGHBOURS),
  /** The chosen plot, so a plan can be worked out before it is drawn and the family told what fits. */
  plot: Plot.nullable().optional(),
});
export type ChatRequest = z.infer<typeof ChatRequest>;

/** Sent beside the reply. "unavailable" means no AI provider answered. */
export type ChatEvents = {
  brief: { update: BriefUpdate; nextTopic?: Topic };
  ready: Record<string, never>;
  patch: HousePatch;
  unavailable: Record<string, never>;
};
export type ChatMessage = UIMessage<never, ChatEvents>;
export type ChatEvent = { [K in keyof ChatEvents]: { type: `data-${K}`; data: ChatEvents[K] } }[keyof ChatEvents];
