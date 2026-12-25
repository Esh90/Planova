import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { stairFlights } from "@/core/geometry";
import { GROUND_FLOOR_LIFT, RAILING_HEIGHT, RAILING_THICKNESS } from "../constants";
import { QuadBuffer, planBox } from "./quadBuffer";

export interface StairMeshes { steps: BufferGeometry; railing: BufferGeometry }

const BALUSTER_SPACING = 0.9;
/** Thickness of each tread on the flights above the ground floor. */
const UPPER_TREAD = 0.2;

/**
 * Steps for every flight, each a solid run from its own floor, plus a railing round the hole on the
 * top floor. Flights above the ground are open underneath, so the flight below keeps its headroom.
 */
export function buildStairMeshes(house: House): StairMeshes | null {
  const flights = stairFlights(house);
  if (flights.length === 0) return null;
  const steps = new QuadBuffer();
  const stair = flights[flights.length - 1];
  for (const flight of flights) {
    const base = flight.floor * house.storeyHeight;
    const run = flight.d / flight.steps;
    const rise = house.storeyHeight / flight.steps;
    for (let i = 0; i < flight.steps; i++) {
      // The ground flight is solid to the floor; upper flights are thick treads, so the space below stays open.
      const bottom = flight.floor === 0 ? base : base + (i + 1) * rise - UPPER_TREAD;
      const [min, max] = planBox(flight.x, flight.y + i * run, flight.x + flight.w, flight.y + (i + 1) * run, bottom, base + (i + 1) * rise + GROUND_FLOOR_LIFT);
      steps.addBox(min, max, (face) => face !== "-y" || flight.floor > 0);
    }
  }

  const railing = new QuadBuffer();
  const level = (stair.floor + 1) * house.storeyHeight;
  const half = RAILING_THICKNESS / 2;
  const rail = (x0: number, y0: number, x1: number, y1: number) => {
    const [min, max] = planBox(x0 - half, y0 - half, x1 + half, y1 + half, level + RAILING_HEIGHT - RAILING_THICKNESS, level + RAILING_HEIGHT);
    railing.addBox(min, max);
    const length = Math.hypot(x1 - x0, y1 - y0);
    const count = Math.max(1, Math.ceil(length / BALUSTER_SPACING));
    for (let i = 0; i <= count; i++) {
      const [px, py] = [x0 + ((x1 - x0) * i) / count, y0 + ((y1 - y0) * i) / count];
      const [bMin, bMax] = planBox(px - half, py - half, px + half, py + half, level, level + RAILING_HEIGHT);
      railing.addBox(bMin, bMax);
    }
  };
  const [x0, y0, x1, y1] = [stair.x, stair.y, stair.x + stair.w, stair.y + stair.d];
  rail(x0, y0, x0, y1);
  rail(x1, y0, x1, y1);
  rail(x0, y0, x1, y0);
  return { steps: steps.toGeometry(), railing: railing.toGeometry() };
}
