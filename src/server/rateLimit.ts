const HOUR_MS = 3_600_000;
const MAX_TRACKED_VISITORS = 5000;

/** Best effort: serverless instances don't share memory, so the provider spend limit is the real safety net. */
export function createRateLimit(callsPerHour: number, now: () => number = Date.now) {
  const visits = new Map<string, number[]>();
  return (visitor: string): boolean => {
    const recent = (visits.get(visitor) ?? []).filter((time) => now() - time < HOUR_MS);
    if (recent.length >= callsPerHour) return false;
    if (visits.size >= MAX_TRACKED_VISITORS) visits.clear();
    visits.set(visitor, [...recent, now()]);
    return true;
  };
}

export const visitorOf = (request: Request): string =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
