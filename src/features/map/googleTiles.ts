import { z } from "zod";

/** Visible in the browser, so it must be limited to our own addresses in Google Cloud. */
const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
export const hasGoogle = GOOGLE_KEY !== "";

const API = "https://tile.googleapis.com";
const TIMEOUT_MS = 6000;
const Session = z.object({ session: z.string() });
const Viewport = z.object({ copyright: z.string() });
type MapType = "satellite" | "roadmap";

export interface Bounds { north: number; south: number; east: number; west: number }

/** Google asks for a session before it serves any picture. */
export async function openSession(mapType: MapType): Promise<string> {
  const response = await fetch(`${API}/v1/createSession?key=${encodeURIComponent(GOOGLE_KEY)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({ mapType, language: "en-US", region: "PK" }),
  });
  if (!response.ok) throw new Error(`Google Maps answered ${response.status}`);
  return Session.parse(await response.json()).session;
}

export const googleTiles = (session: string): string =>
  `${API}/v1/2dtiles/{z}/{x}/{y}?session=${encodeURIComponent(session)}&key=${encodeURIComponent(GOOGLE_KEY)}`;

/** The companies behind the pictures in view. Google requires this text on the map, and it changes with the place. */
export async function googleCredit(session: string, zoom: number, { north, south, east, west }: Bounds): Promise<string> {
  const params = new URLSearchParams({
    session, key: GOOGLE_KEY, zoom: String(zoom), north: String(north), south: String(south), east: String(east), west: String(west),
  });
  const response = await fetch(`${API}/tile/v1/viewport?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`Google Maps answered ${response.status}`);
  return Viewport.parse(await response.json()).copyright;
}
