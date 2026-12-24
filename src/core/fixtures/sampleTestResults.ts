import type { TestResult } from "@/core/contracts";

const FLOOR = 0.05;

export const guestPrivacyFail: TestResult = {
  testId: "guestPrivacy", status: "fail",
  title: "Your guest walks through a bedroom",
  detail: "The only washroom door opens from your sister's bedroom.",
  evidence: {
    path: [[2.6, 6.45, FLOOR], [4.1, 6.45, FLOOR], [4.1, 9.85, FLOOR], [2.3, 9.85, FLOOR], [2.275, 8.4, FLOOR]],
    roomIds: ["bed-sister"],
  },
};

export const guestPrivacyPass: TestResult = {
  testId: "guestPrivacy", status: "pass",
  title: "Your guest stays out of private rooms",
  detail: "The washroom now opens from the hall.",
  evidence: { path: [[2.6, 6.45, FLOOR], [4.1, 6.45, FLOOR], [4.1, 8.55, FLOOR], [2.6, 8.55, FLOOR]], roomIds: ["washroom"] },
};

/** Use with sampleHouseUpstairs. */
export const neighbourViewFail: TestResult = {
  testId: "neighbourView", status: "fail",
  title: "Your neighbour can see into your bedroom",
  detail: "The upstairs window faces the house across the street.",
  evidence: {
    rays: [
      { from: [1.85, -13, 4.7], to: [1.0, 6.0, 4.4], blocked: false },
      { from: [1.85, -13, 4.7], to: [1.85, 6.5, 4.4], blocked: false },
      { from: [1.85, -13, 4.7], to: [2.8, 6.0, 4.4], blocked: false },
    ],
    roomIds: ["bed-upper"],
  },
};
