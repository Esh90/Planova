import type { House, Room } from "@/core/contracts";
import { OUTDOOR_ROOM_TYPES, isWalkableRoom } from "@/core/geometry";
import type { Member, Role } from "./family";

/** Kinds of place in a day, turned into this house's own rooms by `placeFor`. */
type Place = "own" | "away" | "prayer" | "kitchen" | "dining" | "lounge" | "outdoors";
interface Activity { place: Place; doing: string }
type Step = { until: number } & Record<Exclude<Role, "adult">, Activity> & { adult: [Activity, Activity] };

const at = (place: Place, doing: string): Activity => ({ place, doing });
const ASLEEP = at("own", "Asleep");

/**
 * An ordinary weekday for a family in Pakistan, in solar hours: our own illustration, not a survey.
 * The first adult works from home; the second goes out to work. Children are at school until two.
 */
const DAY: Step[] = [
  { until: 6.5, adult: [ASLEEP, ASLEEP], elder: at("prayer", "Fajr prayer"), child: ASLEEP },
  { until: 8, adult: [at("kitchen", "Making breakfast"), at("dining", "Breakfast")], elder: at("dining", "Breakfast"), child: at("dining", "Breakfast") },
  { until: 10, adult: [at("kitchen", "Tidying up"), at("away", "At work")], elder: at("outdoors", "Sitting in the sun"), child: at("away", "At school") },
  { until: 13, adult: [at("lounge", "Working from home"), at("away", "At work")], elder: at("lounge", "Reading the paper"), child: at("away", "At school") },
  { until: 14, adult: [at("kitchen", "Cooking lunch"), at("away", "At work")], elder: at("prayer", "Zuhr prayer"), child: at("away", "At school") },
  { until: 15, adult: [at("dining", "Lunch"), at("away", "At work")], elder: at("dining", "Lunch"), child: at("dining", "Lunch") },
  { until: 17, adult: [at("lounge", "Resting"), at("away", "At work")], elder: at("own", "Afternoon nap"), child: at("own", "Homework") },
  { until: 19, adult: [at("kitchen", "Making tea"), at("outdoors", "Tea outside")], elder: at("outdoors", "Tea outside"), child: at("outdoors", "Playing") },
  { until: 20, adult: [at("kitchen", "Cooking dinner"), at("lounge", "Watching the news")], elder: at("lounge", "Watching TV"), child: at("lounge", "Watching TV") },
  { until: 21, adult: [at("dining", "Dinner"), at("dining", "Dinner")], elder: at("dining", "Dinner"), child: at("dining", "Dinner") },
  { until: 22, adult: [at("lounge", "Family time"), at("lounge", "Family time")], elder: ASLEEP, child: at("lounge", "Family time") },
  { until: 24, adult: [ASLEEP, ASLEEP], elder: ASLEEP, child: ASLEEP },
];

/** Open ground worth sitting out in: a garden, courtyard or lawn rather than a strip for air. */
const OUTDOOR_MIN_SIDE = 2;

function placeFor(house: House, member: Member, place: Place): Room | null {
  const find = (test: (room: Room) => boolean) => house.rooms.find((room) => test(room) && isWalkableRoom(room)) ?? null;
  const own = (member.bedroomId ? house.rooms.find((room) => room.id === member.bedroomId) : null) ?? find((r) => r.type === "bedroom");
  const lounge = find((r) => r.id === "lounge") ?? find((r) => r.type === "lounge");
  switch (place) {
    case "away": return null;
    case "own": return own;
    case "prayer": return find((r) => r.type === "prayer") ?? own;
    case "kitchen": return find((r) => r.type === "kitchen") ?? lounge;
    case "dining": return find((r) => r.id === "dining") ?? lounge;
    case "lounge": return lounge;
    case "outdoors":
      return find((r) => OUTDOOR_ROOM_TYPES.has(r.type) && r.type !== "porch" && Math.min(r.w, r.d) >= OUTDOOR_MIN_SIDE)
        ?? find((r) => r.type === "terrace" && r.id !== "landing") ?? lounge;
  }
}

/** Where someone is at an hour of the day and what they are doing; a null room means out of the house. */
export function whereAt(house: House, member: Member, hour: number, adultIndex: number): { room: Room | null; doing: string } {
  const step = DAY.find((s) => hour < s.until) ?? DAY[DAY.length - 1];
  const activity = member.role === "adult" ? step.adult[adultIndex % 2] : step[member.role];
  return { room: placeFor(house, member, activity.place), doing: activity.doing };
}
