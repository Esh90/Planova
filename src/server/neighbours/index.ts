import type { Neighbour, Plot } from "@/core/contracts";
import type { LngLat } from "@/features/map/geo";
import { type PublicLand, publicLandNear } from "@/server/land/landUse";
import { demoBuildings, isDemoArea } from "./demoArea";
import { overpass } from "./overpass";
import { toNeighbours } from "./toNeighbours";
import { typicalBlocks } from "./typicalBlocks";
import type { NeighbourSource } from "./types";

export type NeighbourOrigin = "mapped" | "typical";
/**
 * The houses around the plot, where they came from, and the outline of every mapped building nearby,
 * including any standing on the plot itself, so the map can refuse a plot placed on top of one.
 */
export interface FoundNeighbours { neighbours: Neighbour[]; origin: NeighbourOrigin; buildings: LngLat[][]; publicLand: PublicLand[] }

/** Never fails: saved area, then OpenStreetMap, then typical blocks. */
export async function findNeighbours(plot: Plot, source: NeighbourSource = overpass): Promise<FoundNeighbours> {
  let buildings: LngLat[][] = [];
  // Asked at the same time as the buildings; the saved demo street needs no network.
  const landAsked = isDemoArea(plot.center) ? Promise.resolve([]) : publicLandNear(plot.center).catch((error: unknown) => {
    console.warn(`Land use unavailable: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  });
  try {
    const mapped = demoBuildings(plot.center) ?? (await source.buildingsNear(plot.center));
    buildings = mapped.map(({ outline }) => outline);
    const neighbours = toNeighbours(mapped.filter(({ place }) => !place), plot);
    if (neighbours.length) return { neighbours, origin: "mapped", buildings, publicLand: await landAsked };
  } catch (error) {
    console.warn(`Neighbour buildings unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
  return { neighbours: typicalBlocks(plot), origin: "typical", buildings, publicLand: await landAsked };
}
