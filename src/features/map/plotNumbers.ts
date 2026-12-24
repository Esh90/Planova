import type { Plot } from "@/core/contracts";
import { generatePlan } from "@/core/layout/generatePlan";
import { metresToFeet } from "@/ui/units";

/** Plots in Pakistani housing schemes are sold in marla: 225 square feet, and 20 marla make a kanal. */
const SQFT_PER_MARLA = 225;
const MARLA_PER_KANAL = 20;
const MOST_BEDROOMS = 5;

/** "1,125 sq ft · 5 marla" or "4,500 sq ft · 1 kanal". */
export function areaLabel({ width, depth }: Pick<Plot, "width" | "depth">): string {
  const sqft = Math.round(metresToFeet(width) * metresToFeet(depth));
  const marla = sqft / SQFT_PER_MARLA;
  const local = marla >= MARLA_PER_KANAL
    ? `${+(marla / MARLA_PER_KANAL).toFixed(1)} kanal`
    : `${+marla.toFixed(marla < 10 ? 1 : 0)} marla`;
  return `${sqft.toLocaleString("en")} sq ft · ${local}`;
}

/** The most bedrooms that fit in full, on one floor and on two, worked out by drawing the plans. */
export function bedroomsThatFit(plot: Plot): { oneFloor: number; twoFloors: number } {
  const most = (floors: 1 | 2) => {
    let best = 0;
    for (let bedrooms = 1; bedrooms <= MOST_BEDROOMS; bedrooms++) {
      const house = generatePlan(plot, { people: [], bedrooms, floors, mustHaves: [] });
      if (house.rooms.filter((room) => room.type === "bedroom").length >= bedrooms) best = bedrooms;
    }
    return best;
  };
  return { oneFloor: most(1), twoFloors: most(2) };
}

/** When neighbours shade the plot most, in words, from the day's sunny shares, sunrise to sunset. */
export function shadeWords(day: number[]): string {
  if (day.length === 0) return "";
  const average = day.reduce((sum, share) => sum + share, 0) / day.length;
  const third = Math.ceil(day.length / 3);
  const parts = [["morning", day.slice(0, third)], ["middle of the day", day.slice(third, 2 * third)], ["afternoon", day.slice(2 * third)]] as const;
  const shadiest = parts.map(([name, shares]) => ({ name, sun: shares.reduce((a, b) => a + b, 0) / shares.length })).sort((a, b) => a.sun - b.sun)[0];
  const share = `${Math.round(average * 100)}% of daylight in sun`;
  return shadiest.sun > 0.92 ? `${share}, with hardly any shade from next door` : `${share}; neighbours shade it most in the ${shadiest.name}`;
}
