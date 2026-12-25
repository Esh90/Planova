import { z } from "zod";

/** Units are metres. Origin is the plot's front-left corner seen from the road: x right, y away from the road, z up. */
export const Vec2 = z.tuple([z.number(), z.number()]);
export const Vec3 = z.tuple([z.number(), z.number(), z.number()]);
export type Vec2 = z.infer<typeof Vec2>;
export type Vec3 = z.infer<typeof Vec3>;

export const Plot = z.object({
  center: z.object({ lat: z.number(), lng: z.number() }),
  width: z.number().positive(),
  depth: z.number().positive(),
  /** Compass direction from the road into the plot. */
  bearingDeg: z.number(),
  address: z.string().optional(),
});
export type Plot = z.infer<typeof Plot>;

export const Neighbour = z.object({
  id: z.string(),
  footprint: z.array(Vec2).min(3),
  floors: z.number().int().min(1).max(5),
  floorsSource: z.enum(["user", "osm", "estimated"]),
});
export type Neighbour = z.infer<typeof Neighbour>;

export const PersonRole = z.enum(["parent", "elder", "adult", "child", "helper"]);
export const CarModel = z.enum(["hatchback", "sedan", "suv", "pickup", "none"]);
export type CarModel = z.infer<typeof CarModel>;

/** The most a family can ask for. Raised from 5 bedrooms and 2 floors so larger homes can be planned. */
export const MAX_ROOMS_ASKED = 10;
export const MAX_FLOORS = 4;

export const Brief = z.object({
  people: z.array(z.object({ name: z.string(), role: PersonRole })).default([]),
  bedrooms: z.number().int().min(1).max(MAX_ROOMS_ASKED).optional(),
  washrooms: z.number().int().min(1).max(MAX_ROOMS_ASKED).optional(),
  floors: z.number().int().min(1).max(MAX_FLOORS).optional(),
  cars: z.array(CarModel).optional(),
  guestsVisitOften: z.boolean().optional(),
  separateGuestLounge: z.boolean().optional(),
  kitchenStyle: z.enum(["open", "closed", "main-and-prep"]).optional(),
  style: z.enum(["modern", "warm-minimal", "classic"]).optional(),
  mustHaves: z.array(z.string()).default([]),
});
export type Brief = z.infer<typeof Brief>;

/** "room" is any other room a family asks for, such as a gym, study or dining room: its label says which. */
export const RoomType = z.enum([
  "porch", "guestLounge", "lounge", "hall", "kitchen", "bedroom",
  "washroom", "stairs", "terrace", "yard", "prayer", "store", "room",
]);
export type RoomType = z.infer<typeof RoomType>;

export const Room = z.object({
  id: z.string(),
  type: RoomType,
  label: z.string(),
  floor: z.number().int().min(0).max(MAX_FLOORS - 1),
  x: z.number(),
  y: z.number(),
  w: z.number().positive(),
  d: z.number().positive(),
  privacy: z.enum(["public", "family", "private"]),
  ownerName: z.string().optional(),
});
export type Room = z.infer<typeof Room>;

export const Side = z.enum(["front", "back", "left", "right"]);
export const Screen = z.enum(["none", "slatted", "frosted"]);

export const Opening = z.object({
  id: z.string(),
  kind: z.enum(["door", "window", "open"]),
  /** Room ids, or "outside". For a door, the second id is the room it serves. */
  between: z.tuple([z.string(), z.string()]),
  floor: z.number().int(),
  center: Vec2,
  width: z.number().positive(),
  /** Direction the wall runs. */
  axis: z.enum(["x", "y"]),
  sill: z.number(),
  head: z.number(),
  screen: Screen,
});
export type Opening = z.infer<typeof Opening>;

export const House = z.object({
  id: z.string(),
  templateId: z.string(),
  plot: Plot,
  storeyHeight: z.number().positive(),
  rooms: z.array(Room),
  openings: z.array(Opening),
  finishes: z.object({ style: z.string(), wall: z.string(), floor: z.string(), accent: z.string() }),
});
export type House = z.infer<typeof House>;

export const PatchOp = z.discriminatedUnion("op", [
  /** Keeps the served room (between[1]) and connects it to toRoomId instead. */
  z.object({ op: z.literal("moveDoor"), openingId: z.string(), toRoomId: z.string() }),
  /** Positive delta grows the room towards that side; neighbours on that side shrink. */
  z.object({ op: z.literal("resizeRoom"), roomId: z.string(), side: Side, delta: z.number() }),
  z.object({
    op: z.literal("addRoom"), type: RoomType, floor: z.number().int().min(0).max(MAX_FLOORS - 1),
    overRoomId: z.string().optional(), label: z.string(),
  }),
  /** Turns a room into another kind or name in place, keeping its walls, doors and windows: a store into a dirty kitchen. */
  z.object({ op: z.literal("changeRoom"), roomId: z.string(), type: RoomType.optional(), label: z.string() }),
  /** Takes a strip "size" metres deep off one side of a room for a new room, with a door between the two. */
  z.object({ op: z.literal("splitRoom"), roomId: z.string(), side: Side, size: z.number().positive(), type: RoomType, label: z.string() }),
  z.object({ op: z.literal("setScreen"), openingId: z.string(), screen: Screen }),
  z.object({ op: z.literal("moveWindow"), openingId: z.string(), toSide: Side }),
  z.object({ op: z.literal("setFinish"), key: z.enum(["wall", "floor", "accent"]), value: z.string() }),
]);
export type PatchOp = z.infer<typeof PatchOp>;

export const HousePatch = z.object({ reason: z.string(), ops: z.array(PatchOp).min(1).max(5) });
export type HousePatch = z.infer<typeof HousePatch>;

export const TestId = z.enum(["guestPrivacy", "neighbourView", "carFit", "sunlight", "elderAccess"]);
export type TestId = z.infer<typeof TestId>;

export const TestResult = z.object({
  testId: TestId,
  status: z.enum(["pass", "warn", "fail", "not-applicable"]),
  title: z.string(),
  detail: z.string(),
  measured: z.object({ value: z.number(), unit: z.string(), target: z.number() }).optional(),
  evidence: z.object({
    /** Walking route, in plan coordinates. */
    path: z.array(Vec3).optional(),
    rays: z.array(z.object({ from: Vec3, to: Vec3, blocked: z.boolean() })).optional(),
    /** Rooms to highlight. */
    roomIds: z.array(z.string()).optional(),
  }),
});
export type TestResult = z.infer<typeof TestResult>;

export const VerifiedFix = z.object({
  patch: HousePatch,
  title: z.string(),
  tradeoff: z.string(),
  before: TestResult,
  after: TestResult,
});
export type VerifiedFix = z.infer<typeof VerifiedFix>;

export interface TestContext {
  neighbours: Neighbour[];
  brief: Brief;
  date: Date;
}

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
export interface PatchError {
  code: "not-found" | "no-shared-wall" | "too-small" | "outside-plot" | "unsupported";
  message: string;
}

export type WorldMode = "orbit" | "walk" | "avatar";
export interface WorldProps {
  house: House;
  neighbours: Neighbour[];
  mode: WorldMode;
  activeTest: TestResult | null;
}
