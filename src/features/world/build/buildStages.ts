import type { House } from "@/core/contracts";
import { PARAPET_HEIGHT, SLAB_THICKNESS } from "@/core/geometry";

/** One step of the build: what is happening, when it ends in seconds, and how high the house stands by then. */
export interface BuildStage { label: string; until: number; height: number; furnished: boolean }

/** Seconds each step takes: quick to mark out, slower for the walls so you can watch them rise. */
const TIMES = { markOut: 1.2, plinth: 1.4, walls: 3.2, slab: 1, roof: 1.6, finish: 1.6 };
const FLOOR_NAMES = ["Ground floor", "First floor", "Second floor", "Third floor"];
/** The plinth, the raised base the walls stand on, in metres. */
const PLINTH = 0.3;
/** Everything up to here is above the tallest thing on the roof: parapets and the stair tower. */
const ROOF_CLEARANCE = 1.5;

/** The build, floor by floor, for this house. */
export function buildStages(house: House): BuildStage[] {
  const floors = Math.max(...house.rooms.map((room) => room.floor)) + 1;
  const h = house.storeyHeight;
  const stages: BuildStage[] = [];
  let t = 0;
  const add = (label: string, seconds: number, height: number, furnished = false) => {
    t += seconds;
    stages.push({ label, until: t, height, furnished });
  };
  add("Marking out the plot", TIMES.markOut, 0);
  add("Foundations and plinth", TIMES.plinth, PLINTH);
  for (let floor = 0; floor < floors; floor++) {
    const name = FLOOR_NAMES[floor] ?? `Floor ${floor + 1}`;
    add(`${name} walls`, TIMES.walls, (floor + 1) * h - SLAB_THICKNESS);
    add(floor === floors - 1 ? "Roof slab" : `${name} slab`, TIMES.slab, (floor + 1) * h);
  }
  add("Parapet and roof", TIMES.roof, floors * h + Math.max(PARAPET_HEIGHT, ROOF_CLEARANCE));
  add("Doors, windows and furniture", TIMES.finish, Infinity, true);
  return stages;
}

/** How high the house stands at `seconds` into the build, easing within each step, and which step it is on. */
export function buildAt(stages: BuildStage[], seconds: number): { height: number; index: number } {
  const index = stages.findIndex((stage) => seconds < stage.until);
  if (index === -1) return { height: Infinity, index: stages.length };
  const stage = stages[index];
  const start = index === 0 ? 0 : stages[index - 1].until;
  const from = index === 0 ? 0 : stages[index - 1].height;
  if (!Number.isFinite(stage.height)) return { height: from, index };
  const t = (seconds - start) / (stage.until - start);
  const eased = t * t * (3 - 2 * t);
  return { height: from + (stage.height - from) * eased, index };
}
