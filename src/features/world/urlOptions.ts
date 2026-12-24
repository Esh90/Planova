import type { Quality } from "./scene/quality";

/** Options read from the page address, for demos and screenshots. The world only renders in the browser. */
const param = (name: string) => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(name));

/** `?quality=high` (or medium, low) pins the render quality. */
export function pinnedQuality(): Quality | null {
  const value = param("quality");
  return value === "high" || value === "medium" || value === "low" ? value : null;
}

/** `?start=lounge` starts walk mode inside that room instead of in the street. */
export const startRoomId = (): string | null => param("start");
