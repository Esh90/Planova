import { useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useRef } from "react";
import type { House } from "@/core/contracts";
import { containsPoint } from "@/core/geometry";
import type { Presence } from "./presence";

/** Lights take this long to come up, in seconds, like a dimmer rather than a switch. */
const FADE_IN = 0.6;
/** Rooms nobody has entered yet still show a faint glow, so the house never looks abandoned. */
const UNLIT = 0.06;
/** Someone this far above a room's floor is upstairs, in metres. */
const STOREY_TOLERANCE = 1.2;

export interface LitRooms { level: (roomId: string) => number }

/**
 * How brightly each room is lit, from 0 to 1. With nobody walking the house every room is lit;
 * walking it, a room's lights fade up the first time you step in, and stay on.
 */
export function useLitRooms(house: House, presenceRef: RefObject<Presence>): RefObject<LitRooms> {
  const levels = useRef(new Map<string, number>());
  const active = useRef(false);
  const lit = useRef<LitRooms>({ level: (id) => (active.current ? levels.current.get(id) ?? UNLIT : 1) });

  // A different house starts dark again.
  useEffect(() => { levels.current.clear(); }, [house]);

  useFrame((_, delta) => {
    const point = presenceRef.current.point;
    if (!point) {
      if (active.current) levels.current.clear();
      active.current = false;
      return;
    }
    active.current = true;
    const here = house.rooms.find((room) => Math.abs(point[2] - room.floor * house.storeyHeight) < STOREY_TOLERANCE
      && containsPoint(room, [point[0], point[1]]));
    if (here && !levels.current.has(here.id)) levels.current.set(here.id, UNLIT);
    levels.current.forEach((level, id) => {
      if (level < 1) levels.current.set(id, Math.min(1, level + delta / FADE_IN));
    });
  });
  return lit;
}
