import type { PatchOp, Room } from "@/core/contracts";
import { parkedCars, parkingLayouts } from "@/core/family-tests/carFit";
import type { Candidate, FixFinder } from "./types";

const TOUCHING = 0.02;
/** Sizes move in steps of 5 cm, always rounded up so the car still fits. */
const STEP = 0.05;
const roundUp = (metres: number) => Math.round(Math.ceil((metres - 1e-6) / STEP) * STEP * 100) / 100;

const isBehind = (porch: Room) => (room: Room) =>
  room.floor === porch.floor && Math.abs(room.y - (porch.y + porch.d)) < TOUCHING
  && Math.min(room.x + room.w, porch.x + porch.w) > Math.max(room.x, porch.x);

/** Moves the front of the house back, either taking the space from the front rooms or sharing it with the rooms behind them. */
export const carFitFixes: FixFinder = (house, _failed, { brief }) => {
  const porch = house.rooms.find(({ type }) => type === "porch");
  const cars = parkedCars(brief.cars);
  if (!porch || !cars.length) return [];
  const frontRooms = house.rooms.filter(isBehind(porch));
  const names = frontRooms.map(({ label }) => label.toLowerCase()).join(" and ");

  return parkingLayouts(cars).filter(({ width }) => width <= porch.w).flatMap(({ depth }): Candidate[] => {
    const delta = roundUp(depth - porch.d);
    if (delta <= 0) return [];
    const deepen: PatchOp = { op: "resizeRoom", roomId: porch.id, side: "back", delta };
    const share: PatchOp[] = frontRooms.map(({ id }) => ({ op: "resizeRoom", roomId: id, side: "back", delta: roundUp(delta / 2) }));
    return [
      {
        patch: { reason: "The porch becomes deep enough for the car", ops: [deepen] },
        title: `Make the porch ${delta.toFixed(1)} m deeper`, tradeoff: `Less space in the ${names || "rooms behind it"}.`,
      },
      ...(share.length && share.length < 5 ? [{
        patch: { reason: "The porch becomes deep enough and the rooms share the loss", ops: [...share, deepen] },
        title: `Make the porch ${delta.toFixed(1)} m deeper and share the loss`, tradeoff: "Every room behind the porch gets a little smaller.",
      }] : []),
    ];
  });
};
