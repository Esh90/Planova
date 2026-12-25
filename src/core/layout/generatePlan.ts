import type { Brief, House, Plot, Room } from "@/core/contracts";
import { allocate } from "./allocate";
import { DOOR_WIDTH, MIN_ROOM, PORCH_DEPTH, PRIVACY, STOREY_HEIGHT } from "./constants";
import { outsideOpening } from "./openingPlan";
import { groundFloor, upperFloor } from "./floorPlans";
import { type Frame, frameFor } from "./frame";
import { planOpenings } from "./planOpenings";
import { extraId, type Program, programFor } from "./program";
import { SPARE_ROOM, SPARE_SPACE } from "./stacks";
import { findLayoutProblem, reachableRooms } from "./validate";

/** A plan is usable when its shape is sound and you can walk from the street into every indoor room. */
function isUsable(house: House): boolean {
  if (findLayoutProblem(house)) return false;
  const reachable = reachableRooms(house);
  return house.rooms.every((room) => room.type === "terrace" || reachable.has(room.id));
}

function build(plot: Plot, program: Program, frame: Frame, floors: number, mustBeUsable = true, bedroomsDownstairs = 1, extrasUpstairs = 0): House | null {
  const items = allocate(program, frame, floors, bedroomsDownstairs, extrasUpstairs);
  const ground = groundFloor(frame, items.ground);
  const uppers = items.uppers.map((upper, level) => upperFloor(frame, upper, level + 1));
  if (!ground || uppers.some((upper) => upper === null)) return null;
  const rooms = [...ground, ...uppers.flatMap((upper) => upper ?? [])];
  const extras = [frame.openPlan ? "open" : "", frame.side?.kind ?? ""].filter(Boolean);
  const storeys = floors === 1 ? "single" : floors === 2 ? "double" : `${floors}-storey`;
  const templateId = [frame.arrangement, ...extras, storeys].join("-");
  const house: House = {
    id: `house-${templateId}`, templateId, plot, storeyHeight: STOREY_HEIGHT,
    rooms, openings: planOpenings(rooms, frame, program.openKitchen), finishes: program.finishes,
  };
  return !mustBeUsable || isUsable(house) ? house : null;
}

/** Simpler versions of the brief to try, in order, when the full brief doesn't fit the plot. */
function* fallbacks(program: Program): Generator<Program> {
  yield program;
  // Rooms the family asked for by name come before a separate guest lounge, which is our default.
  if ((program.extras.length > 0 || program.attached) && program.guestLounge !== false) yield* fallbacks({ ...program, guestLounge: false });
  // Then asked-for rooms give way one at a time, the last one named first, never all at once.
  else if (program.extras.length > 0) yield* fallbacks({ ...program, extras: program.extras.slice(0, -1) });
  else if (program.washrooms > 1) yield* fallbacks({ ...program, washrooms: program.washrooms - 1 });
  else if (program.bedrooms.length > 1) yield* fallbacks({ ...program, bedrooms: program.bedrooms.slice(0, -1) });
  else if (program.guestLounge !== false) yield* fallbacks({ ...program, guestLounge: false });
}

/**
 * Builds a floor plan from a template, in plain code with no AI. One storey is tried first unless the
 * family asked for two; if the brief doesn't fit, the plan drops the least important rooms first.
 */
export function generatePlan(plot: Plot, brief: Brief): House {
  const program = programFor(brief);
  // Floors the family chose are kept: two or more exactly, and one while any version of the brief fits
  // on one, with the plan notes saying what gave way; a second floor only if nothing fits at all.
  // When they never said, one floor is tried first, but the rooms they asked for beat staying low:
  // a second floor, then a third, comes before any room is dropped.
  const passes: number[][] = program.floors && program.floors >= 2 ? [[program.floors]] : program.floors === 1 ? [[1], [2]] : [[1, 2, 3]];
  let smallest = program;
  for (const floorOptions of passes) {
    for (const option of fallbacks(program)) {
      smallest = option;
      // An open plan that can't fit falls back to the hall plan before any room is dropped.
      const frames = option.openPlan ? [frameFor(plot, option), frameFor(plot, { ...option, openPlan: false })] : [frameFor(plot, option)];
      for (const frame of frames) {
        for (const floors of floorOptions) {
          // Two floors: one bedroom downstairs first, then more downstairs if upstairs is too full, then none.
          const attempt = (extrasUp: number) => build(plot, option, frame, floors, true, 1, extrasUp)
            ?? (floors >= 2 ? [2, 3, 0].reduce<House | null>((found, count) => found ?? build(plot, option, frame, floors, true, count, extrasUp), null) : null);
          // Asked-for rooms that don't fit downstairs move upstairs, one at a time, before any is dropped.
          const upstairsChoices = floors >= 2 ? Array.from({ length: option.extras.length + 1 }, (_, i) => i) : [0];
          const house = upstairsChoices.reduce<House | null>((found, extrasUp) => found ?? attempt(extrasUp), null);
          if (house) return withAskedRooms(house, program);
        }
      }
    }
  }
  // The plot is too small for a sound plan: show the simplest one rather than nothing.
  return build(plot, smallest, frameFor(plot, smallest), 1, false) ?? minimalHouse(plot, smallest);
}

/**
 * A room the family asked for that didn't fit where it was planned takes a spare room big enough for
 * it, on any floor, rather than being left out while space stands empty.
 */
function withAskedRooms(house: House, program: Program): House {
  let rooms = house.rooms;
  // A plan that already has a dining area needs no second one: it becomes the dining room, and the
  // asked-for room is left as spare space for anything else still waiting.
  const asked = rooms.find((room) => room.id === extraId("dining"));
  if (asked && rooms.some((room) => room.id === "dining")) {
    rooms = rooms.map((room) => (room.id === "dining" ? { ...room, label: asked.label }
      : room === asked ? { ...room, type: "room", label: SPARE_ROOM } : room));
  }
  for (const extra of program.extras) {
    const id = extraId(extra.kind);
    if (rooms.some((room) => room.id === id)) continue;
    const min = MIN_ROOM[extra.type];
    const spare = rooms.find((room) => (room.label === SPARE_ROOM || room.label === SPARE_SPACE)
      && Math.min(room.w, room.d) >= min.side && room.w * room.d >= min.area);
    if (!spare) continue;
    rooms = rooms.map((room) => (room === spare ? { ...room, id, type: extra.type, label: extra.label, privacy: PRIVACY[extra.type] } : room));
    house = { ...house, openings: house.openings.map((o) => (o.between.includes(spare.id) ? { ...o, between: o.between.map((b) => (b === spare.id ? id : b)) as [string, string] } : o)) };
  }
  return { ...house, rooms };
}

/** Porch and one room, for plots too small for any template. */
function minimalHouse(plot: Plot, program: Program): House {
  const porch = Math.min(plot.depth / 3, PORCH_DEPTH);
  const lounge: Room = { id: "lounge", type: "lounge", label: "Lounge", floor: 0, x: 0, y: porch, w: plot.width, d: plot.depth - porch, privacy: "family" };
  const door = outsideOpening("d-main", lounge, "front", "door", DOOR_WIDTH);
  return {
    id: "house-minimal", templateId: "minimal", plot, storeyHeight: STOREY_HEIGHT, finishes: program.finishes,
    rooms: [{ id: "porch", type: "porch", label: "Porch", floor: 0, x: 0, y: 0, w: plot.width, d: porch, privacy: "public" }, lounge],
    openings: door ? [door] : [],
  };
}
