import type { Room } from "@/core/contracts";
import type { Candidate, FixFinder } from "./types";

/** Rooms that suit a shared washroom door, best first. */
const DOOR_ROOMS: Room["type"][] = ["hall", "lounge", "guestLounge"];

const TRADEOFFS: Partial<Record<Room["type"], string>> = {
  hall: "The bedroom loses its direct door to the washroom.",
  lounge: "The washroom door will be visible from the lounge.",
  guestLounge: "The family will pass through the guest lounge to use this washroom.",
};
const lower = (label: string) => label.toLowerCase();

/** Opens a washroom from a shared room instead of a bedroom. */
export const guestPrivacyFixes: FixFinder = (house) => {
  const typeOf = new Map(house.rooms.map((room) => [room.id, room]));
  const doors = house.openings.filter(({ kind, between }) =>
    kind === "door" && typeOf.get(between[1])?.type === "washroom" && typeOf.get(between[0])?.privacy === "private");
  return DOOR_ROOMS.flatMap((type) => house.rooms.filter((room) => room.type === type).flatMap((room) =>
    doors.flatMap((door): Candidate[] => {
      const washroom = typeOf.get(door.between[1]);
      if (!washroom || washroom.floor !== room.floor) return [];
      return [{
        patch: { reason: "Guests reach the washroom without entering a bedroom", ops: [{ op: "moveDoor", openingId: door.id, toRoomId: room.id }] },
        title: `Open the ${lower(washroom.label)} from the ${lower(room.label)}`,
        tradeoff: TRADEOFFS[type] ?? "",
      }];
    })));
};
