import type { Neighbour, Plot } from "@/core/contracts";
import { demoBuildings } from "./demoArea";
import { overpass } from "./overpass";
import { toNeighbours } from "./toNeighbours";
import { typicalBlocks } from "./typicalBlocks";
import type { NeighbourSource } from "./types";

export type NeighbourOrigin = "mapped" | "typical";
export interface FoundNeighbours { neighbours: Neighbour[]; origin: NeighbourOrigin }

/** Never fails: saved area, then OpenStreetMap, then typical blocks. */
export async function findNeighbours(plot: Plot, source: NeighbourSource = overpass): Promise<FoundNeighbours> {
  try {
    const neighbours = toNeighbours(demoBuildings(plot.center) ?? (await source.buildingsNear(plot.center)), plot);
    if (neighbours.length) return { neighbours, origin: "mapped" };
  } catch (error) {
    console.warn(`Neighbour buildings unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
  return { neighbours: typicalBlocks(plot), origin: "typical" };
}
