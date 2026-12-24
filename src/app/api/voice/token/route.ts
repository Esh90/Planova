import { createRateLimit, visitorOf } from "@/server/rateLimit";
import { createVoiceToken } from "@/server/voice/deepgramToken";

const CALLS_PER_HOUR = 40;
const withinLimit = createRateLimit(CALLS_PER_HOUR);
const unavailable = () => Response.json({ message: "Voice isn't available right now." }, { status: 503 });

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.DEEPGRAM_API_KEY;
  if (!apiKey) return unavailable();
  if (!withinLimit(visitorOf(request))) return Response.json({ message: "Please keep typing for now." }, { status: 429 });
  try {
    return Response.json({ token: await createVoiceToken(apiKey) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.warn(`Voice token failed: ${error instanceof Error ? error.message : String(error)}`);
    return unavailable();
  }
}
