import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { findStair } from "@/core/geometry";
import { GROUND_FLOOR_LIFT, RAILING_HEIGHT, RAILING_THICKNESS } from "../constants";
import { QuadBuffer, planBox } from "./quadBuffer";

export interface StairMeshes { steps: BufferGeometry; railing: BufferGeometry }

const BALUSTER_SPACING = 0.9;

/** Solid steps, plus a railing around the stair hole on the floor above. */
export function buildStairMeshes(house: House): StairMeshes | null {
  const stair = findStair(house);
  if (!stair) return null;
  const steps = new QuadBuffer();
  const base = stair.floor * house.storeyHeight;
  const run = stair.d / stair.steps;
  const rise = house.storeyHeight / stair.steps;
  for (let i = 0; i < stair.steps; i++) {
    const [min, max] = planBox(stair.x, stair.y + i * run, stair.x + stair.w, stair.y + (i + 1) * run, base, base + (i + 1) * rise + GROUND_FLOOR_LIFT);
    steps.addBox(min, max, (face) => face !== "-y");
  }

  const railing = new QuadBuffer();
  const level = base + house.storeyHeight;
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
