import type { House, TestResult } from "@/core/contracts";
import { guestPrivacyFail, guestPrivacyPass, neighbourViewFail, sampleBrief, sampleHouse, sampleHouseUpstairs, samplePlot } from "@/core/fixtures";
import { applyPatch } from "@/core/layout/applyPatch";
import { generateHouse } from "@/core/layout/generateHouse";

/** The sample after a verified fix, or unchanged if the fix were ever refused. */
function fixed(house: House, ...ops: Parameters<typeof applyPatch>[1]["ops"]): House {
  const result = applyPatch(house, { reason: "sandbox", ops });
  return result.ok ? result.value : house;
}

const neighbourFixed: TestResult = {
  ...neighbourViewFail, status: "pass", title: "Your neighbour can no longer see in", detail: "A slatted privacy screen blocks the view.",
  evidence: { ...neighbourViewFail.evidence, rays: neighbourViewFail.evidence.rays?.map((ray) => ({ ...ray, blocked: true })) },
};

/** Any real place other than the sample, to try the satellite ground. */
const REAL_PLOT = { ...samplePlot, center: { lat: 33.7077, lng: 73.0502 }, bearingDeg: 30, address: "Test plot" };

/** Fixed scenes for checking the family tests and their fixes in 3D, for developers only. */
export const TEST_SCENES: Record<string, { house: House; test: TestResult | null }> = {
  "Guest problem": { house: sampleHouse, test: guestPrivacyFail },
  "Guest fixed": { house: fixed(sampleHouse, { op: "moveDoor", openingId: "d-wash", toRoomId: "hall" }), test: guestPrivacyPass },
  "Neighbour problem": { house: sampleHouseUpstairs, test: neighbourViewFail },
  "Neighbour fixed": { house: fixed(sampleHouseUpstairs, { op: "setScreen", openingId: "w-upper", screen: "slatted" }), test: neighbourFixed },
  "Real plot (satellite)": { house: generateHouse(REAL_PLOT, sampleBrief), test: null },
};
