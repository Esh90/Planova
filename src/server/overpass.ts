const ENDPOINT = "https://overpass-api.de/api/interpreter";
const CACHE_SECONDS = 86_400;

/** Asks OpenStreetMap a question. The browser never calls Overpass directly. */
export async function askOverpass(query: string, timeoutMs: number): Promise<unknown> {
  const response = await fetch(`${ENDPOINT}?data=${encodeURIComponent(query)}`, {
    headers: { "User-Agent": "Planova/0.1" }, signal: AbortSignal.timeout(timeoutMs), next: { revalidate: CACHE_SECONDS },
  });
  if (!response.ok) throw new Error(`Overpass answered ${response.status}`);
  return response.json();
}
