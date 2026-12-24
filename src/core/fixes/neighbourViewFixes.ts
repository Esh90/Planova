import { type Opening, type PatchOp, Side } from "@/core/contracts";
import type { Candidate, FixFinder } from "./types";

const MAX_OPS = 5;

/** Screens every window of the rooms that can be seen, or moves the window to another side. */
export const neighbourViewFixes: FixFinder = (house, failed) => {
  const exposed = new Set(failed.evidence.roomIds);
  const windows = house.openings.filter(({ kind, between, screen }) =>
    kind === "window" && screen === "none" && between.some((id) => exposed.has(id)));
  if (!windows.length || windows.length > MAX_OPS) return [];

  const screenAll = (screen: Exclude<Opening["screen"], "none">): PatchOp[] => windows.map(({ id }) => ({ op: "setScreen", openingId: id, screen }));
  const screens: Candidate[] = [
    {
      patch: { reason: "Slats break the neighbour's view", ops: screenAll("slatted") },
      title: "Add a slatted privacy screen", tradeoff: "Air still passes, but the room gets a little less daylight and view.",
    },
    {
      patch: { reason: "Frosted glass breaks the neighbour's view", ops: screenAll("frosted") },
      title: "Use frosted glass", tradeoff: "Daylight still comes in, but you can't see out.",
    },
  ];
  const [window] = windows;
  const moves = windows.length > 1 ? [] : Side.options.map((toSide): Candidate => ({
    patch: { reason: "The window faces away from the neighbour", ops: [{ op: "moveWindow", openingId: window.id, toSide }] },
    title: `Move the window to the ${toSide}`, tradeoff: "The room gets its light from a different side.",
  }));
  return [...screens, ...moves];
};
