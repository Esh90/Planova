import type { Neighbour, Plot } from "@/core/contracts";
import type { LngLat } from "@/features/map/geo";
import { islamabadNear } from "@/server/islamabad";
import { type LandUse, type PublicLand, landUseNear } from "@/server/land/landUse";
import { DEMO_REACH, demoBuildings, isDemoArea } from "./demoArea";
import { RADIUS_METRES } from "./overpass";
import { overpass } from "./overpass";
import { toNeighbours } from "./toNeighbours";
import { typicalBlocks } from "./typicalBlocks";
import type { NeighbourSource } from "./types";

export type NeighbourOrigin = "mapped" | "typical";
/**
 * The houses around the plot, where they came from, and the outline of every mapped building nearby,
 * including any standing on the plot itself, so the map can refuse a plot placed on top of one.
 */
/** `reach` is how far around the plot the buildings are known, in metres: nothing is offered beyond it. */
export interface FoundNeighbours {
  neighbours: Neighbour[]; origin: NeighbourOrigin; buildings: LngLat[][]; publicLand: PublicLand[]; residential: LngLat[][]; reach: number;
}

/** Never fails: saved area, then the Islamabad data, then OpenStreetMap, then typical blocks. */
export async function findNeighbours(plot: Plot, source: NeighbourSource = overpass): Promise<FoundNeighbours> {
  if (!isDemoArea(plot.center)) {
    const local = await islamabadNear(plot.center, RADIUS_METRES).catch((error: unknown) => {
      console.warn(`Islamabad data unavailable: ${error instanceof Error ? error.message : String(error)}`);
      return null;
    });
    if (local) {
      const neighbours = toNeighbours(local.buildings, plot);
      const land = { buildings: local.buildings.map(({ outline }) => outline), publicLand: local.publicLand, residential: local.residential, reach: RADIUS_METRES };
      // Every building here is known, so open land around the plot stays open: no stand-in houses.
      return { neighbours, origin: "mapped", ...land };
    }
  }
  let buildings: LngLat[][] = [];
  // Asked at the same time as the buildings; the saved demo street needs no network.
  const none: LandUse = { publicLand: [], residential: [] };
  const landAsked = isDemoArea(plot.center) ? Promise.resolve(none) : landUseNear(plot.center).catch((error: unknown) => {
    console.warn(`Land use unavailable: ${error instanceof Error ? error.message : String(error)}`);
    return none;
  });
  try {
    const mapped = demoBuildings(plot.center) ?? (await source.buildingsNear(plot.center));
    buildings = mapped.map(({ outline }) => outline);
    const neighbours = toNeighbours(mapped.filter(({ place }) => !place), plot);
    const reach = isDemoArea(plot.center) ? DEMO_REACH : RADIUS_METRES;
    if (neighbours.length) return { neighbours, origin: "mapped", buildings, reach, ...(await landAsked) };
  } catch (error) {
    console.warn(`Neighbour buildings unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
  return { neighbours: typicalBlocks(plot), origin: "typical", buildings, reach: isDemoArea(plot.center) ? DEMO_REACH : RADIUS_METRES, ...(await landAsked) };
}
