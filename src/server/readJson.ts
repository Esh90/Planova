import type { z } from "zod";

/** Reads and checks a request body. Returns null when it is too large, not JSON or the wrong shape. */
export async function readJson<T extends z.ZodType>(request: Request, schema: T, maxLength: number): Promise<z.infer<T> | null> {
  const text = await request.text();
  if (text.length > maxLength) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null; // Not JSON: the caller answers with a clear 400.
  }
}
