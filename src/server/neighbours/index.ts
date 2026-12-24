import type { Neighbour, Plot } from "@/core/contracts";
import type { LngLat } from "@/features/map/geo";
import { demoBuildings } from "./demoArea";
import { overpass } from "./overpass";
import { toNeighbours } from "./toNeighbours";
import { typicalBlocks } from "./typicalBlocks";
import type { NeighbourSource } from "./types";

export type NeighbourOrigin = "mapped" | "typical";
/**
 * The houses around the plot, where they came from, and the outline of every mapped building nearby,
 * including any standing on the plot itself, so the map can refuse a plot placed on top of one.
 */
export interface FoundNeighbours { neighbours: Neighbour[]; origin: NeighbourOrigin; buildings: LngLat[][] }

/** Never fails: saved area, then OpenStreetMap, then typical blocks. */
export async function findNeighbours(plot: Plot, source: NeighbourSource = overpass): Promise<FoundNeighbours> {
  let buildings: LngLat[][] = [];
  try {
    const mapped = demoBuildings(plot.center) ?? (await source.buildingsNear(plot.center));
    buildings = mapped.map(({ outline }) => outline);
    const neighbours = toNeighbours(mapped.filter(({ place }) => !place), plot);
    if (neighbours.length) return { neighbours, origin: "mapped", buildings };
  } catch (error) {
    console.warn(`Neighbour buildings unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
  return { neighbours: typicalBlocks(plot), origin: "typical", buildings };
}
