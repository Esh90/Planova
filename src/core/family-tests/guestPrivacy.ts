import type { Room, TestResult } from "@/core/contracts";
import { shortestRoute } from "./roomGraph";
import type { FamilyTest } from "./types";

const base = { testId: "guestPrivacy" } as const;
const isPrivate = (room: Room) => room.privacy === "private";
const inSentence = (label: string) => label.charAt(0).toLowerCase() + label.slice(1);

const nothingToTest: TestResult = {
  ...base, status: "not-applicable", title: "No guest walk to test",
  detail: "This floor plan has no lounge or washroom yet.", evidence: {},
};

/** Follows the guest's shortest walk to a washroom. It fails when they can't avoid a private room. */
export const guestPrivacy: FamilyTest = (house) => {
  const start = house.rooms.find(({ type }) => type === "guestLounge") ?? house.rooms.find(({ type }) => type === "lounge");
  const isWashroom = (room: Room) => room.type === "washroom";
  if (!start || !house.rooms.some(isWashroom)) return nothingToTest;

  // A guest uses a washroom they can reach politely, even if an ensuite is closer.
  const polite = shortestRoute(house, start, isWashroom, (room) => !isPrivate(room));
  if (polite) {
    const washroom = polite.rooms[polite.rooms.length - 1], before = polite.rooms[polite.rooms.length - 2];
    return {
      ...base, status: "pass", title: "Your guest stays out of private rooms",
      detail: `The guest reaches the ${inSentence(washroom.label)} from the ${inSentence(before.label)}, about ${polite.length.toFixed(0)} m away.`,
      measured: { value: 0, unit: "private rooms crossed", target: 0 },
      evidence: { path: polite.path, roomIds: [washroom.id] },
    };
  }

  const only = shortestRoute(house, start, isWashroom, () => true);
  if (!only) {
    return {
      ...base, status: "fail", title: "Your guest can't reach a washroom",
      detail: `No doors connect the ${inSentence(start.label)} to a washroom.`, evidence: { roomIds: [start.id] },
    };
  }
  const crossed = only.rooms.filter(isPrivate);
  return {
    ...base, status: "fail", title: "Your guest walks through a bedroom",
    detail: `The only way to the washroom passes through: ${crossed.map(({ label }) => label).join(", ")}.`,
    measured: { value: crossed.length, unit: "private rooms crossed", target: 0 },
    evidence: { path: only.path, roomIds: crossed.map(({ id }) => id) },
  };
};
