import { z } from "zod";

const GRANT_URL = "https://api.deepgram.com/v1/auth/grant";
const TIMEOUT_MS = 5000;
/** Only needed while the browser connects. The connection stays open afterwards. */
const TOKEN_SECONDS = 30;
const Grant = z.object({ access_token: z.string().min(1) });

/** A short-lived token for the browser. Our own key never leaves the server. Needs a key with the Member role. */
export async function createVoiceToken(apiKey: string): Promise<string> {
  const response = await fetch(GRANT_URL, {
    method: "POST", headers: { Authorization: `Token ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl_seconds: TOKEN_SECONDS }), signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store",
  });
  if (!response.ok) throw new Error(`Deepgram answered ${response.status}`);
  return Grant.parse(await response.json()).access_token;
}
