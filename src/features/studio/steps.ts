export const STEPS = [
  { id: "plot", label: "Plot" },
  { id: "family", label: "Family" },
  { id: "plan", label: "Floor plan" },
  { id: "house", label: "House" },
] as const;

export type StepId = (typeof STEPS)[number]["id"];
