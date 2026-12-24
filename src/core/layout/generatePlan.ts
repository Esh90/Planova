import type { Brief, House, Plot, Room } from "@/core/contracts";
import { allocate } from "./allocate";
import { DOOR_WIDTH, PORCH_DEPTH, STOREY_HEIGHT } from "./constants";
import { outsideOpening } from "./openingPlan";
import { groundFloor, upperFloor } from "./floorPlans";
import { type Frame, frameFor } from "./frame";
import { planOpenings } from "./planOpenings";
import { type Program, programFor } from "./program";
import { findLayoutProblem, reachableRooms } from "./validate";

/** A plan is usable when its shape is sound and you can walk from the street into every indoor room. */
function isUsable(house: House): boolean {
  if (findLayoutProblem(house)) return false;
  const reachable = reachableRooms(house);
  return house.rooms.every((room) => room.type === "terrace" || reachable.has(room.id));
}

function build(plot: Plot, program: Program, frame: Frame, floors: number, mustBeUsable = true, bedroomsDownstairs = 1): House | null {
  const items = allocate(program, frame, floors, bedroomsDownstairs);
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
  if (program.extras.length > 0) yield* fallbacks({ ...program, extras: [] });
  // Attached washrooms were asked for in so many words, so the separate guest lounge goes first.
  else if (program.attached && program.guestLounge !== false) yield* fallbacks({ ...program, guestLounge: false });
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
  // A family that asked for one storey keeps it while any version of the brief fits on one;
  // only then does a second storey beat having no plan at all.
  // A family that asked for two or more floors gets exactly that many.
  const passes: number[][] = program.floors && program.floors >= 2 ? [[program.floors]] : program.floors === 1 ? [[1], [2]] : [[1, 2]];
  let smallest = program;
  for (const floorOptions of passes) {
    for (const option of fallbacks(program)) {
      smallest = option;
      // An open plan that can't fit falls back to the hall plan before any room is dropped.
      const frames = option.openPlan ? [frameFor(plot, option), frameFor(plot, { ...option, openPlan: false })] : [frameFor(plot, option)];
      for (const frame of frames) {
        for (const floors of floorOptions) {
          // Two floors: one bedroom downstairs first, then more downstairs if upstairs is too full, then none.
          const house = build(plot, option, frame, floors)
            ?? (floors >= 2 ? [2, 3, 0].reduce<House | null>((found, count) => found ?? build(plot, option, frame, floors, true, count), null) : null);
          if (house) return house;
        }
      }
    }
  }
  // The plot is too small for a sound plan: show the simplest one rather than nothing.
  return build(plot, smallest, frameFor(plot, smallest), 1, false) ?? minimalHouse(plot, smallest);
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
