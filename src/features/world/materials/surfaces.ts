import type { House, Room } from "@/core/contracts";
import { isWalkableRoom } from "@/core/geometry";

/** Every kind of surface the house is drawn with. One material each. */
export type Surface =
  | "wallInterior" | "wallExterior" | "ceiling" | "roof" | "boundary"
  | "marble" | "wood" | "tile" | "terrazzo" | "concrete" | "pavers" | "terraceTile"
  | "accent" | "frame" | "metal" | "glass" | "frostedGlass" | "slats"
  | "ground" | "street" | "kerb" | "neighbour" | "neighbourRoof"
  | "fabric" | "linen" | "ceramic" | "appliance" | "plant" | "rug" | "planting"
  | "teak" | "stone" | "trim" | "glow" | "cove" | "art" | "bark" | "leaves" | "clayTile";

/** Yards at least this wide on both sides are gardens, laid to lawn. */
const GARDEN_LAWN = 2;

export type FloorSurface = Extract<Surface, "marble" | "wood" | "tile" | "terrazzo" | "concrete" | "pavers" | "terraceTile" | "planting">;

const FLOOR_FINISHES: Record<string, FloorSurface> = {
  marble: "marble", wood: "wood", oak: "wood", walnut: "wood", tile: "tile", tiles: "tile",
  terrazzo: "terrazzo", concrete: "concrete", cement: "concrete",
};

/** The floor the user chose, for the main living rooms. Unknown names fall back to marble. */
export function chosenFloor(house: House): FloorSurface {
  const name = house.finishes.floor.toLowerCase();
  const match = Object.keys(FLOOR_FINISHES).find((key) => name.includes(key));
  return match ? FLOOR_FINISHES[match] : "marble";
}

/** Wet and outdoor rooms keep a practical floor whatever finish is chosen. */
export function floorSurfaceFor(room: Room, house: House): FloorSurface {
  switch (room.type) {
    case "porch":
      return "pavers";
    case "yard":
      // A strip too narrow to stand in is a planted gap for light and air; a big yard is a lawn.
      return !isWalkableRoom(room) || Math.min(room.w, room.d) >= GARDEN_LAWN ? "planting" : "pavers";
    case "terrace":
      return "terraceTile";
    case "washroom":
    case "kitchen":
      return "tile";
    case "bedroom":
      return chosenFloor(house) === "marble" ? "wood" : chosenFloor(house);
    case "store":
      return "concrete";
    default:
      return chosenFloor(house);
  }
}
