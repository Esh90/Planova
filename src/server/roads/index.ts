import { type Road, RoadList } from "@/features/map/roadList";
import { isDemoArea } from "@/server/neighbours/demoArea";
import { askOverpass } from "@/server/overpass";
import saved from "./demoRoads.json" with { type: "json" };
import { MapElements, pickRoads } from "./pickRoads";

const TIMEOUT_MS = 8000;
/** The free service turns away a question that comes together with another one, so it is asked once more. */
const RETRY_MS = 1500;
const RADIUS = 130;
/** Every kind of road and track a plot could be placed across, from motorways to dirt tracks. */
const KINDS = "motorway|trunk|primary|secondary|tertiary|residential|living_street|unclassified|road|service|track|pedestrian|busway";

const question = ({ lat, lng }: { lat: number; lng: number }) => `[out:json][timeout:8];way[highway~"^(${KINDS})$"](around:${RADIUS},${lat},${lng});out tags geom;`;

/** The roads around a point. The demo area is saved, so it works without the network. */
export async function findRoads(center: { lat: number; lng: number }): Promise<Road[]> {
  if (isDemoArea(center)) return RoadList.parse(saved);
  const ask = () => askOverpass(question(center), TIMEOUT_MS);
  const answer = await ask().catch(async (error: unknown) => {
    console.warn(`Asking for the roads again: ${error instanceof Error ? error.message : String(error)}`);
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    return ask();
  });
  const { remark, elements } = MapElements.parse(answer);
  if (remark && !elements.length) throw new Error(`Overpass: ${remark}`);
  return pickRoads(elements);
}
