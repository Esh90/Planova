import { type RefObject, createContext, useContext, useRef } from "react";
import type { Vec3 } from "@/core/contracts";

/**
 * Where the person exploring the house is, in plan coordinates: the first-person walker or the
 * avatar. Doors swing open and rooms light up around this point; null while looking from above.
 */
export interface Presence { point: Vec3 | null }

const NOBODY: RefObject<Presence> = { current: { point: null } };
export const PresenceContext = createContext<RefObject<Presence>>(NOBODY);

export const usePresence = () => useContext(PresenceContext);
export const usePresenceStore = () => useRef<Presence>({ point: null });
