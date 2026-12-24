/**
 * Public Overpass servers with the same OpenStreetMap data. Any one of them is sometimes overloaded
 * or down, so a question goes to the first, then to the next if no answer has come shortly after.
 */
const ENDPOINTS = [
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
/** How long to wait for one server before also asking the next. */
const STAGGER_MS = 1500;
const CACHE_SECONDS = 86_400;

/** Asks OpenStreetMap a question, taking the first good answer from any server. The browser never calls Overpass directly. */
export async function askOverpass(query: string, timeoutMs: number): Promise<unknown> {
  const done = new AbortController();
  const ask = async (endpoint: string, index: number): Promise<unknown> => {
    await new Promise((resolve) => setTimeout(resolve, index * STAGGER_MS));
    if (done.signal.aborted) throw new Error("Already answered");
    const response = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": "Planova/0.1" },
      signal: AbortSignal.any([done.signal, AbortSignal.timeout(timeoutMs)]),
      next: { revalidate: CACHE_SECONDS },
    });
    if (!response.ok) throw new Error(`Overpass ${new URL(endpoint).host} answered ${response.status}`);
    return response.json();
  };
  try {
    return await Promise.any(ENDPOINTS.map(ask));
  } catch (error) {
    const reasons = error instanceof AggregateError ? error.errors.map((e: unknown) => (e instanceof Error ? e.message : String(e))) : [String(error)];
    throw new Error(`No Overpass server answered: ${reasons.join("; ")}`);
  } finally {
    done.abort();
  }
}
