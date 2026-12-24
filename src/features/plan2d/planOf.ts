import type { CarModel, House } from "@/core/contracts";
import { chainsOf } from "./dimensions";
import { furnish } from "./furniture";
import { labelRoom } from "./labels";
import { frontDoor, parkCars } from "./parking";
import { overlaps, sheetOf } from "./sheet";

/** The sample plot. Text and margins grow with larger plots, so they look the same size on screen. */
const BASE = { width: 9.5, depth: 13.7 };
const KERB = 1.25;
const ENTRANCE_WIDTH = 1.4;

/** Everything on the sheet, worked out from the house alone. `compact` is for phones: larger names and fewer sizes. */
export function planOf(house: House, floor: number, cars: CarModel[] | undefined, compact: boolean) {
  const { width, depth } = house.plot;
  const unit = Math.max(width / BASE.width, depth / BASE.depth);
  const sheet = sheetOf(house, floor);
  const text = compact ? { name: 0.4 * unit, size: null, chain: 0.36 * unit } : { name: 0.285 * unit, size: 0.235 * unit, chain: 0.235 * unit };
  const kitchen = sheet.rooms.find(({ room }) => room.type === "kitchen");
  const kitchenAt = kitchen && { x: kitchen.x + kitchen.w / 2, y: kitchen.y + kitchen.h / 2 };
  const porch = floor === 0 ? sheet.rooms.find(({ room }) => room.type === "porch") : undefined;
  const parked = porch ? parkCars(porch, cars, sheet.openings) : [];
  const rooms = sheet.rooms.map((room) => {
    const openings = sheet.openings.filter(({ gap, zones }) => [gap, ...zones].some((zone) => overlaps(zone, room)));
    return { ...room, ...labelRoom(room, furnish(room, openings, kitchenAt), room === porch ? parked : [], openings, text) };
  });
  const chains = chainsOf(sheet, house.plot);
  const entrance = porch && frontDoor(porch, sheet.openings);
  // Words in front of the house stay clear of the cars.
  const doorX = entrance ? entrance.x + entrance.w / 2 : 0;
  const carOnRight = parked.some(({ x, w }) => x + w > doorX && x < doorX + ENTRANCE_WIDTH * unit);
  const roadSideX = rooms.find(({ room }) => room.type === "porch")?.label?.x ?? width * 0.7;
  const kerb = Math.max(depth + KERB * unit, ...parked.map(({ y, h }) => y + h + 0.25));
  return {
    unit, text, rooms, parked, entrance, carOnRight, roadSideX, kerb, walls: sheet.walls, openings: sheet.openings,
    chains: compact ? chains.filter(({ whole }) => whole).map((chain) => ({ ...chain, line: 0 })) : chains,
  };
}
