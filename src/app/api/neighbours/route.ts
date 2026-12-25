import { z } from "zod";
import { Plot } from "@/core/contracts";
import { findNeighbours } from "@/server/neighbours";
import { createRateLimit, visitorOf } from "@/server/rateLimit";
import { readJson } from "@/server/readJson";

const MAX_BODY_LENGTH = 2000;
const CALLS_PER_HOUR = 150;
const withinLimit = createRateLimit(CALLS_PER_HOUR);

const MAX_SIDE_METRES = 60;
const SafePlot = Plot.extend({
  center: z.object({ lat: z.number().min(-85).max(85), lng: z.number().min(-180).max(180) }),
  width: z.number().positive().max(MAX_SIDE_METRES), depth: z.number().positive().max(MAX_SIDE_METRES),
});

export async function POST(request: Request): Promise<Response> {
  const plot = await readJson(request, SafePlot, MAX_BODY_LENGTH);
  if (!plot) return Response.json({ message: "That plot couldn't be read." }, { status: 400 });
  if (!withinLimit(visitorOf(request))) return Response.json({ message: "Too many searches. Please try again later." }, { status: 429 });
  return Response.json(await findNeighbours(plot));
}
