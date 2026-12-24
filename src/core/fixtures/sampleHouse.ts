import type { Brief, House, Neighbour, Opening, Plot, Room } from "@/core/contracts";

/** A 25 x 45 ft house with deliberate problems: see the family tests. */
export const samplePlot: Plot = {
  center: { lat: 33.6495, lng: 72.9968 },
  width: 7.6,
  depth: 13.7,
  bearingDeg: 0,
  address: "Sample plot",
};

const room = (
  id: string, type: Room["type"], label: string,
  [x, y, w, d]: [number, number, number, number],
  privacy: Room["privacy"], floor = 0,
): Room => ({ id, type, label, floor, x, y, w, d, privacy });

const door = (
  id: string, between: [string, string], center: [number, number],
  width: number, axis: Opening["axis"], kind: Opening["kind"] = "door",
): Opening => ({ id, kind, between, floor: 0, center, width, axis, sill: 0, head: 2.2, screen: "none" });

const frontOrBackWindow = (id: string, roomId: string, center: [number, number], width: number, floor = 0): Opening => ({
  id, kind: "window", between: ["outside", roomId], floor, center, width, axis: "x", sill: 0.75, head: 2.35, screen: "none",
});

export const sampleHouse: House = {
  id: "sample-house",
  templateId: "narrow-25x45",
  plot: samplePlot,
  storeyHeight: 3.2,
  rooms: [
    room("porch", "porch", "Porch", [0, 0, 7.6, 3.9], "public"),
    room("guest-lounge", "guestLounge", "Guest lounge", [0, 3.9, 3.5, 3.6], "public"),
    room("lounge", "lounge", "Lounge", [3.5, 3.9, 4.1, 4.1], "family"),
    room("hall", "hall", "Hall", [3.5, 8.0, 1.25, 2.4], "family"),
    room("kitchen", "kitchen", "Kitchen", [4.75, 8.0, 2.85, 2.4], "family"),
    room("washroom", "washroom", "Washroom", [0, 7.5, 3.5, 1.6], "family"),
    room("bed-sister", "bedroom", "Sister's bedroom", [0, 9.1, 3.5, 4.1], "private"),
    room("bed-parents", "bedroom", "Parents' bedroom", [3.5, 10.4, 4.1, 2.8], "private"),
    room("yard", "yard", "Back yard", [0, 13.2, 7.6, 0.5], "family"),
  ],
  openings: [
    door("d-main", ["outside", "lounge"], [4.45, 3.9], 0.9, "x"),
    door("d-guest", ["lounge", "guest-lounge"], [3.5, 6.45], 1.0, "y"),
    door("o-hall", ["lounge", "hall"], [4.125, 8.0], 1.1, "x", "open"),
    door("o-kitchen", ["lounge", "kitchen"], [6.15, 8.0], 2.4, "x", "open"),
    door("d-sister", ["hall", "bed-sister"], [3.5, 9.85], 0.8, "y"),
    door("d-parents", ["hall", "bed-parents"], [4.12, 10.4], 0.8, "x"),
    door("d-wash", ["bed-sister", "washroom"], [2.275, 9.1], 0.75, "x"),
    frontOrBackWindow("w-guest", "guest-lounge", [1.75, 3.9], 1.9),
    frontOrBackWindow("w-lounge", "lounge", [6.05, 3.9], 1.4),
    frontOrBackWindow("w-sister", "bed-sister", [1.8, 13.2], 1.6),
    frontOrBackWindow("w-parents", "bed-parents", [5.85, 13.2], 1.7),
  ],
  finishes: { style: "warm-minimal", wall: "warm-white", floor: "marble", accent: "walnut" },
};

/** The sample house after "Add a bedroom upstairs for me". Its front window faces the house across the street. */
export const sampleHouseUpstairs: House = {
  ...sampleHouse,
  id: "sample-house-upstairs",
  rooms: [
    ...sampleHouse.rooms,
    room("bed-upper", "bedroom", "Upstairs bedroom", [0, 3.9, 3.7, 4.1], "private", 1),
    room("terrace", "terrace", "Terrace", [3.7, 3.9, 3.9, 9.3], "family", 1),
  ],
  openings: [
    ...sampleHouse.openings,
    frontOrBackWindow("w-upper", "bed-upper", [1.85, 3.9], 2.2, 1),
    { ...door("d-upper", ["terrace", "bed-upper"], [3.7, 6.75], 0.9, "y"), floor: 1 },
  ],
};

const block = (id: string, x: number, y: number, w: number, d: number, floors: number): Neighbour => ({
  id, floors, floorsSource: "estimated",
  footprint: [[x, y], [x + w, y], [x + w, y + d], [x, y + d]],
});

export const sampleNeighbours: Neighbour[] = [
  block("left", -7.6, 4, 7.55, 9.3, 2),
  block("right", 7.65, 4, 7.55, 9.3, 2),
  block("behind", 0, 13.8, 7.6, 9.3, 1),
  block("across", 0, -22.3, 7.6, 9.3, 2),
];

export const sampleBrief: Brief = {
  people: [
    { name: "Mother", role: "parent" },
    { name: "Father", role: "parent" },
    { name: "Sister", role: "adult" },
    { name: "You", role: "adult" },
  ],
  bedrooms: 2, washrooms: 1, floors: 1, cars: ["sedan"],
  guestsVisitOften: true, separateGuestLounge: true, kitchenStyle: "open", style: "warm-minimal", mustHaves: [],
};
