import type { CarModel } from "@/core/contracts";
import { CAR_GAP, CAR_SIZES, DRIVER_SIDE_GAP } from "@/core/family-tests/constants";
import { parkedCars, parkingLayouts } from "@/core/family-tests/carFit";
import type { Rect, SheetOpening } from "./sheet";

/** Beside the front door, so people can walk in. */
const DOOR_SIDE = 0.2;
const NEAR = 0.05;

/** The door from the porch into the house. */
export const frontDoor = (porch: Rect, openings: SheetOpening[]): Rect | undefined =>
  openings.find(({ kind, axis, gap }) => kind === "door" && axis === "x" && Math.abs(gap.y + gap.h - porch.y) < NEAR)?.gap;

/** The family's cars at true size, nose towards the house. A car that is too long sticks out of the porch, as it would in real life. */
export function parkCars(porch: Rect, cars: CarModel[] | undefined, openings: SheetOpening[]): Rect[] {
  const parked = parkedCars(cars);
  if (!parked.length) return [];
  const sizes = parked.map((car) => CAR_SIZES[car]);
  const [beside, inLine] = parkingLayouts(parked);
  const inRow = porch.w >= beside.width && (porch.h >= beside.depth || porch.h < inLine.depth);
  const blockWidth = inRow ? sizes.reduce((sum, { width }) => sum + width, 0) + DRIVER_SIDE_GAP * (sizes.length - 1) : Math.max(...sizes.map(({ width }) => width));
  const door = frontDoor(porch, openings);
  const sides = door ? [[porch.x, door.x - DOOR_SIDE], [door.x + door.w + DOOR_SIDE, porch.x + porch.w]] : [[porch.x, porch.x + porch.w]];
  const [from, to] = sides.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
  const start = Math.min(Math.max(porch.x + CAR_GAP, (from + to - blockWidth) / 2), Math.max(porch.x, porch.x + porch.w - blockWidth - CAR_GAP));
  let x = start, y = porch.y + CAR_GAP;
  return sizes.map(({ width, length }) => {
    const box = { x, y, w: width, h: length };
    if (inRow) x += width + DRIVER_SIDE_GAP; else y += length + CAR_GAP;
    return box;
  });
}
