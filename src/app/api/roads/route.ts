import { z } from "zod";
import { createRateLimit, visitorOf } from "@/server/rateLimit";
import { readJson } from "@/server/readJson";
import { findRoads } from "@/server/roads";

const MAX_BODY_LENGTH = 200;
const CALLS_PER_HOUR = 100;
const withinLimit = createRateLimit(CALLS_PER_HOUR);
const Center = z.object({ lat: z.number().min(-85).max(85), lng: z.number().min(-180).max(180) });

export async function POST(request: Request): Promise<Response> {
  const center = await readJson(request, Center, MAX_BODY_LENGTH);
  if (!center) return Response.json({ message: "That place couldn't be read." }, { status: 400 });
  if (!withinLimit(visitorOf(request))) return Response.json({ message: "Too many searches. Please try again later." }, { status: 429 });
  try {
    return Response.json(await findRoads(center));
  } catch (error) {
    console.warn(`Roads unavailable: ${error instanceof Error ? error.message : String(error)}`);
    return Response.json({ message: "The roads are unavailable." }, { status: 503 });
  }
}
