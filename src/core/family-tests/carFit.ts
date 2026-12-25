import type { CarModel, Room, TestResult } from "@/core/contracts";
import { CAR_GAP, CAR_SIZES, DRIVER_SIDE_GAP } from "./constants";
import type { FamilyTest } from "./types";

const base = { testId: "carFit" } as const;
const TOLERANCE = 0.005;
type ParkedCar = Exclude<CarModel, "none">;

export interface Space { width: number; depth: number }
const NAMES: Record<ParkedCar, string> = { hatchback: "hatchback", sedan: "sedan", suv: "SUV", pickup: "pickup" };

export const parkedCars = (cars: CarModel[] | undefined): ParkedCar[] => (cars ?? []).filter((car): car is ParkedCar => car !== "none");

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Space needed nose-in, with cars next to each other or one behind the other. */
export function parkingLayouts(cars: ParkedCar[]): [sideBySide: Space, inLine: Space] {
  const lengths = cars.map((car) => CAR_SIZES[car].length), widths = cars.map((car) => CAR_SIZES[car].width);
  const besideOne = DRIVER_SIDE_GAP + CAR_GAP;
  return [
    { width: sum(widths) + DRIVER_SIDE_GAP * cars.length + CAR_GAP, depth: Math.max(...lengths) + CAR_GAP * 2 },
    { width: Math.max(...widths) + besideOne, depth: sum(lengths) + CAR_GAP * (cars.length + 1) },
  ];
}

export const fits = (porch: Room, need: Space): boolean => porch.w + TOLERANCE >= need.width && porch.d + TOLERANCE >= need.depth;

/** Compares the porch with the family's cars, leaving room for the driver to get out. */
export const carFit: FamilyTest = (house, { brief }) => {
  const cars = parkedCars(brief.cars);
  if (!cars.length) {
    return { ...base, status: "not-applicable", title: "No car to park", detail: "You didn't mention a car.", evidence: {} };
  }
  const name = cars.length === 1 ? `Your ${NAMES[cars[0]]}` : "Your cars";
  const verb = cars.length === 1 ? "doesn't" : "don't";
  const porch = house.rooms.find(({ type }) => type === "porch");
  if (!porch) {
    return { ...base, status: "fail", title: `${name} ${verb} have a parking space`, detail: "This floor plan has no porch.", evidence: {} };
  }
  const layouts = parkingLayouts(cars);
  const evidence: TestResult["evidence"] = { roomIds: [porch.id] };
  const fitting = layouts.find((layout) => fits(porch, layout));
  if (fitting) {
    return {
      ...base, status: "pass", title: `${name} ${cars.length === 1 ? "fits" : "fit"} in the porch`,
      detail: `The porch is ${porch.d.toFixed(1)} m deep and ${fitting.depth.toFixed(1)} m is needed.`,
      measured: { value: porch.d, unit: "m deep", target: fitting.depth }, evidence,
    };
  }
  const [sideBySide, inLine] = layouts;
  const need = porch.w + TOLERANCE >= sideBySide.width ? sideBySide : inLine;
  const tooNarrow = porch.w + TOLERANCE < need.width;
  return {
    ...base, status: "fail", title: `${name} ${verb} fit in the porch`,
    detail: tooNarrow
      ? `The porch is ${porch.w.toFixed(1)} m wide. Your cars need ${need.width.toFixed(1)} m with space to open the doors.`
      : `The porch is ${porch.d.toFixed(1)} m deep. ${name} ${cars.length === 1 ? "needs" : "need"} about ${need.depth.toFixed(1)} m with space around.`,
    measured: tooNarrow ? { value: porch.w, unit: "m wide", target: need.width } : { value: porch.d, unit: "m deep", target: need.depth },
    evidence,
  };
};
