export type StepId = "plot" | "family" | "plan" | "house";

/** Where "back" leads from each step after the first. */
export const BACK: Record<Exclude<StepId, "plot">, { to: StepId; label: string }> = {
  family: { to: "plot", label: "Plot" },
  plan: { to: "family", label: "Family" },
  house: { to: "plan", label: "Floor plan" },
};
