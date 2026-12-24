import { useState } from "react";
import type { House } from "@/core/contracts";

/** Two versions of the same house on the same plot: a fix applied to it, not a different house. */
const sameHouse = (a: House, b: House) => a.id === b.id && a.plot.width === b.plot.width && a.plot.depth === b.plot.depth;

/**
 * The house as it was before the latest change, so a fix can be compared with the problem it
 * solved. Null for a new house. Showing "before" is local to the world and changes nothing.
 */
export function useBeforeAfter(house: House): { before: House | null; showingBefore: boolean; setShowingBefore: (on: boolean) => void } {
  const [track, setTrack] = useState<{ house: House; before: House | null }>({ house, before: null });
  const [showingBefore, setShowingBefore] = useState(false);
  // Remember the last version when a new one arrives, as React recommends for values derived from props.
  if (track.house !== house) {
    setTrack({ house, before: sameHouse(track.house, house) ? track.house : null });
    setShowingBefore(false);
  }
  return { before: track.before, showingBefore: showingBefore && track.before !== null, setShowingBefore };
}
