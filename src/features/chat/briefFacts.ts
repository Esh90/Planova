import type { Brief, CarModel } from "@/core/contracts";

type Settled = Required<Omit<Brief, "people" | "mustHaves">>;

/** Used for anything the user didn't mention. Always shown as an assumption. */
export const DEFAULTS: Settled = {
  bedrooms: 2, washrooms: 1, floors: 1, cars: ["sedan"],
  guestsVisitOften: true, separateGuestLounge: true, kitchenStyle: "open", style: "warm-minimal",
};

export const CAR_NAMES: Record<CarModel, string> = { hatchback: "Hatchback", sedan: "Sedan", suv: "SUV", pickup: "Pickup", none: "No car" };
export const KITCHEN_NAMES: Record<Settled["kitchenStyle"], string> = { open: "Open", closed: "Closed", "main-and-prep": "Main and prep" };
export const STYLE_NAMES: Record<Settled["style"], string> = { modern: "Modern", "warm-minimal": "Warm and minimal", classic: "Classic" };
const yesNo = (value: boolean) => (value ? "Yes" : "No");

const FORMATTERS: { [K in keyof Settled]: { label: string; show: (value: Settled[K]) => string } } = {
  bedrooms: { label: "Bedrooms", show: String },
  washrooms: { label: "Washrooms", show: String },
  floors: { label: "Floors", show: String },
  cars: { label: "Cars", show: (cars) => cars.map((car) => CAR_NAMES[car]).join(", ") || "No car" },
  guestsVisitOften: { label: "Guests visit often", show: yesNo },
  separateGuestLounge: { label: "Separate guest lounge", show: yesNo },
  kitchenStyle: { label: "Kitchen", show: (style) => KITCHEN_NAMES[style] },
  style: { label: "Style", show: (style) => STYLE_NAMES[style] },
};

export interface Fact { key: string; label: string; value: string; assumed: boolean }

const factFor = <K extends keyof Settled>(key: K, brief: Brief): Fact => {
  const known = brief[key] as Settled[K] | undefined;
  const { label, show } = FORMATTERS[key];
  return { key, label, value: show(known ?? DEFAULTS[key]), assumed: known === undefined };
};

export const settledFacts = (brief: Brief): Fact[] => (Object.keys(FORMATTERS) as (keyof Settled)[]).map((key) => factFor(key, brief));

const definedOnly = (brief: Brief): Partial<Brief> => Object.fromEntries(Object.entries(brief).filter(([, value]) => value !== undefined));

/**
 * What the user said, with defaults in every gap but one: the number of floors stays unset unless they
 * chose it, so the plan can tell "one floor, as you asked" from "one floor, if everything fits".
 */
export const completeBrief = (brief: Brief): Brief => ({ people: [], mustHaves: [], ...DEFAULTS, floors: undefined, ...definedOnly(brief) });
