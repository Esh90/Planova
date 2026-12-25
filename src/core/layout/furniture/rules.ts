import type { RoomType } from "@/core/contracts";
import type { ExtraKind } from "../program";
import { FURNITURE } from "./catalog";
import { CORNERS, againstAnyWall, againstWall, beside, inFront, opposite, tryPlace, wallsByPreference } from "./placement";
import { type RoomSpace, type Wall, footprintSize } from "./space";

/** Gaps in metres between related pieces. */
const COFFEE_TABLE_GAP = 0.45;
const SEATING_GAP = 1.6;
/** Rooms at least this wide and deep get a double bed. */
const DOUBLE_BED_ROOM = 2.6;

const otherWalls = (space: RoomSpace, used: Wall) => wallsByPreference(space).filter((wall) => wall !== used);

function bedroom(space: RoomSpace) {
  const roomy = Math.min(space.inner.w, space.inner.d) >= DOUBLE_BED_ROOM;
  const walls = wallsByPreference(space);
  const bed = againstAnyWall(space, roomy ? "doubleBed" : "singleBed", walls) ?? againstAnyWall(space, "singleBed", walls);
  if (bed) {
    beside(space, "sideTable", bed, -1);
    beside(space, "sideTable", bed, 1);
  }
  const rest = bed ? otherWalls(space, opposite(bed.facing)) : walls;
  if (!againstAnyWall(space, "wardrobe", rest)) againstAnyWall(space, "smallWardrobe", rest);
  againstAnyWall(space, "desk", rest);
}

function lounge(space: RoomSpace) {
  const sofa = againstAnyWall(space, "sofa", wallsByPreference(space)) ?? againstAnyWall(space, "loveseat", wallsByPreference(space));
  if (!sofa) return;
  inFront(space, "coffeeTable", sofa, COFFEE_TABLE_GAP, false);
  // The TV goes on the wall the sofa faces, or failing that wherever it fits.
  if (!againstWall(space, "tvUnit", sofa.facing)) againstAnyWall(space, "tvUnit", otherWalls(space, opposite(sofa.facing)));
  if (!againstAnyWall(space, "bigPlant", wallsByPreference(space), undefined, CORNERS)) againstAnyWall(space, "plant", wallsByPreference(space));
}

function guestLounge(space: RoomSpace) {
  const sofa = againstAnyWall(space, "sofa", wallsByPreference(space)) ?? againstAnyWall(space, "loveseat", wallsByPreference(space));
  if (!sofa) return;
  inFront(space, "coffeeTable", sofa, COFFEE_TABLE_GAP, false);
  inFront(space, "armchair", sofa, SEATING_GAP, true);
  if (!againstAnyWall(space, "bigPlant", wallsByPreference(space), undefined, CORNERS)) againstAnyWall(space, "plant", wallsByPreference(space));
}

/** An open plan's dining space: a table in the middle with room to walk round it, and a plant. */
export function dining(space: RoomSpace) {
  const along: Wall = space.inner.w >= space.inner.d ? "front" : "left";
  const { w, d } = footprintSize("diningTable", along);
  tryPlace(space, "diningTable", { x: space.inner.x + (space.inner.w - w) / 2, y: space.inner.y + (space.inner.d - d) / 2, w, d }, along);
  againstAnyWall(space, "bigPlant", wallsByPreference(space), undefined, CORNERS);
}

function kitchen(space: RoomSpace) {
  const walls = wallsByPreference(space);
  for (const wall of walls) {
    const length = (wall === "front" || wall === "back" ? space.inner.w : space.inner.d) - FURNITURE.fridge.w - 0.1;
    const counter = length >= FURNITURE.counter.w / 2 ? againstWall(space, "counter", wall, length) : null;
    if (counter) {
      if (!beside(space, "fridge", counter, 1) && !beside(space, "fridge", counter, -1)) againstAnyWall(space, "fridge", walls);
      return;
    }
  }
  againstAnyWall(space, "fridge", walls);
}

function washroom(space: RoomSpace) {
  const walls = wallsByPreference(space);
  againstAnyWall(space, "wc", walls);
  againstAnyWall(space, "basin", walls);
  againstAnyWall(space, "shower", walls);
}

function terrace(space: RoomSpace) {
  againstAnyWall(space, "outdoorSet", wallsByPreference(space));
  againstAnyWall(space, "plant", wallsByPreference(space));
}

/** What goes in each kind of room, most important first. A piece that can't fit cleanly is left out. */
export const ROOM_RULES: Partial<Record<RoomType, (space: RoomSpace) => void>> = {
  bedroom,
  lounge,
  guestLounge,
  kitchen,
  washroom,
  terrace,
  prayer: (space) => { againstAnyWall(space, "prayerRug", wallsByPreference(space)); },
  store: (space) => {
    const walls = wallsByPreference(space);
    againstAnyWall(space, "shelf", walls);
    againstAnyWall(space, "shelf", walls);
  },
};

/** Rooms asked for by name, which share the "room" type, furnished for what they are. Our own simple choices. */
export const EXTRA_RULES: Partial<Record<ExtraKind, (space: RoomSpace) => void>> = {
  gym: (space) => { const walls = wallsByPreference(space); againstAnyWall(space, "rug", walls); againstAnyWall(space, "shelf", walls); againstAnyWall(space, "bigPlant", walls); },
  study: (space) => { const walls = wallsByPreference(space); againstAnyWall(space, "desk", walls); againstAnyWall(space, "shelf", walls); againstAnyWall(space, "armchair", walls); },
  library: (space) => { const walls = wallsByPreference(space); againstAnyWall(space, "shelf", walls); againstAnyWall(space, "shelf", walls); againstAnyWall(space, "armchair", walls); },
  dining,
  media: lounge,
  play: (space) => { const walls = wallsByPreference(space); againstAnyWall(space, "rug", walls); againstAnyWall(space, "shelf", walls); },
  laundry: (space) => { const walls = wallsByPreference(space); againstAnyWall(space, "counter", walls); againstAnyWall(space, "shelf", walls); },
};
