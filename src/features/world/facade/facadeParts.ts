import type { House } from "@/core/contracts";
import { OUTDOOR_ROOM_TYPES, WALL_THICKNESS, buildWallPieces, gateOpening, near } from "@/core/geometry";
import type { Surface } from "../materials/surfaces";
import { gatePillars, GATE_PILLAR_HEIGHT } from "../mesh/openingLayout";
import { doorCanopy, parapetCap, tileCanopies, windowSurrounds } from "./facadeExtras";
import { type FacadeBox, type Front, box, frontOf } from "./facadeKit";

export type { FacadeBox } from "./facadeKit";

export type FacadeStyle = "modern" | "warm-minimal" | "classic" | "mediterranean" | "industrial" | "contemporary-dark";

/** Facade sizes in metres, our own design choices. */
const FRAME = { thickness: 0.28, projection: 0.75, rise: 0.35 };
const SLAT = { pitch: 0.09, width: 0.05, depth: 0.05, standOff: 0.01, maxPanel: 2.6 };
const STONE = { width: 0.6, projection: 0.08 };
const CORNICE = { height: 0.22, projection: 0.16 };
const PLINTH = { height: 0.5, projection: 0.06 };
const GATE_LEAF = { height: 1.7, minLength: 1 };
const LAMP = { size: 0.22, wallWidth: 0.12, wallHeight: 0.26, wallZ: 2.0 };

const STYLES: FacadeStyle[] = ["contemporary-dark", "mediterranean", "industrial", "classic", "warm-minimal", "modern"];

export function facadeStyle(house: House): FacadeStyle {
  const style = house.finishes.style.toLowerCase();
  return STYLES.find((name) => style.includes(name)) ?? (style.includes("warm") ? "warm-minimal" : "modern");
}




/** A projecting picture frame round the upper front room, with a wood soffit and downlights under it. */
function frameBox(house: House, front: Front, surface: Surface = "wallExterior"): FacadeBox[] {
  // The widest proper room upstairs, never a hall or landing.
  const room = front.rooms.filter((r) => r.floor > 0 && !OUTDOOR_ROOM_TYPES.has(r.type) && r.type !== "hall")
    .sort((a, b) => b.w - a.w)[0];
  if (!room) return [];
  const { thickness: t, projection: p, rise } = FRAME;
  const [x0, x1] = [room.x, room.x + room.w];
  const [y0, y1] = [front.face - p, front.face];
  const [z0, z1] = [room.floor * house.storeyHeight - t, (room.floor + 1) * house.storeyHeight + rise];
  const parts = [
    box(surface, x0, y0, x1, y1, z1 - t, z1),
    box(surface, x0, y0, x1, y1, z0, z0 + t),
    box(surface, x0, y0, x0 + t, y1, z0, z1),
    box(surface, x1 - t, y0, x1, y1, z0, z1),
    box("teak", x0 + t, y0, x1 - t, y1, z0 - 0.02, z0),
  ];
  for (const fraction of [0.3, 0.7]) {
    const x = x0 + (x1 - x0) * fraction;
    parts.push(box("glow", x - 0.06, (y0 + y1) / 2 - 0.06, x + 0.06, (y0 + y1) / 2 + 0.06, z0 - 0.03, z0 - 0.02));
  }
  return parts;
}

/** Vertical wood slats over the longest plain stretch of the ground-floor front wall. */
function slatCladding(house: House, front: Front, panelWidth: number): FacadeBox[] {
  const plain = buildWallPieces(house)
    .filter((p) => p.floor === 0 && p.axis === "x" && near(p.at, front.line) && p.bottom === 0 && p.top >= house.storeyHeight - 0.01)
    .sort((a, b) => (b.to - b.from) - (a.to - a.from))[0];
  if (!plain) return [];
  const width = Math.min(panelWidth, plain.to - plain.from - 0.3);
  if (width < 0.6) return [];
  const start = (plain.from + plain.to) / 2 - width / 2;
  const [y0, y1] = [front.face - SLAT.standOff - SLAT.depth, front.face - SLAT.standOff];
  const parts: FacadeBox[] = [];
  for (let x = start; x + SLAT.width <= start + width + 1e-6; x += SLAT.pitch) {
    parts.push(box("teak", x, y0, x + SLAT.width, y1, 0.05, house.storeyHeight - 0.15));
  }
  return parts;
}

/** A tall strip of stone where the front rooms meet, from the ground to the parapet. */
function stoneStrip(house: House, front: Front): FacadeBox[] {
  const ground = front.rooms.filter((r) => r.floor === 0).sort((a, b) => a.x - b.x);
  if (ground.length === 0) return [];
  const centre = ground.length > 1 ? ground[1].x : ground[0].x + STONE.width;
  const [x0, x1] = [centre - STONE.width / 2, centre + STONE.width / 2];
  const clash = house.openings.some((o) => o.axis === "x" && near(o.center[1], front.line)
    && Math.abs(o.center[0] - centre) < o.width / 2 + STONE.width / 2);
  if (clash || x0 < 0) return [];
  return [box("stone", x0, front.face - STONE.projection, x1, front.face, 0, front.top)];
}

/** Classic details: a moulded band at each floor line, a stone plinth, and surrounds round front windows. */
export function classicDetails(house: House, front: Front): FacadeBox[] {
  const ground = front.rooms.filter((r) => r.floor === 0);
  if (ground.length === 0) return [];
  const [x0, x1] = [Math.min(...ground.map((r) => r.x)), Math.max(...ground.map((r) => r.x + r.w))];
  const parts: FacadeBox[] = [box("stone", x0, front.face - PLINTH.projection, x1, front.face, 0, PLINTH.height)];
  const floors = Math.max(...house.rooms.map((r) => r.floor)) + 1;
  for (let f = 1; f <= floors; f++) {
    const z = f === floors ? front.top : f * house.storeyHeight;
    parts.push(box("trim", x0, front.face - CORNICE.projection, x1, front.face, z - CORNICE.height, z));
  }
  return [...parts, ...windowSurrounds(house, front)];
}

/** A sliding gate leaf parked behind the boundary wall beside the gate: wood slats, or metal bars for classic. */
function gateLeaf(house: House, style: FacadeStyle): FacadeBox[] {
  const gate = gateOpening(house);
  if (!gate) return [];
  const from = gate.center[0] - gate.width / 2;
  const length = Math.min(gate.width, from - 0.05);
  if (length < GATE_LEAF.minLength) return [];
  const [y0, y1] = [WALL_THICKNESS / 2 + 0.05, WALL_THICKNESS / 2 + 0.1];
  const bars = style === "classic" || style === "industrial" || style === "mediterranean";
  const surface: Surface = bars ? "metal" : "teak";
  const parts: FacadeBox[] = [box("metal", from - length, y0, from, y1, GATE_LEAF.height - 0.05, GATE_LEAF.height)];
  for (let x = from - length; x + SLAT.width <= from; x += bars ? 0.14 : SLAT.pitch) {
    parts.push(box(surface, x, y0, x + (bars ? 0.03 : SLAT.width), y1, 0.08, GATE_LEAF.height - 0.05));
  }
  return parts;
}

/** Warm lamps on the gate pillars and either side of the front door. */
function lamps(house: House, front: Front): FacadeBox[] {
  const parts = gatePillars(house).map(([x, , z]): FacadeBox => {
    const half = LAMP.size / 2;
    const top = GATE_PILLAR_HEIGHT;
    return { surface: "glow", min: [x - half, top, z - half], max: [x + half, top + LAMP.size, z + half] };
  });
  const door = house.openings.find((o) => o.id === "d-main");
  if (door) {
    for (const side of [-1, 1]) {
      const x = door.center[0] + side * (door.width / 2 + 0.3);
      parts.push(box("glow", x - LAMP.wallWidth / 2, front.face - 0.08, x + LAMP.wallWidth / 2, front.face, LAMP.wallZ, LAMP.wallZ + LAMP.wallHeight));
    }
  }
  return parts;
}

/** Every facade detail for the house's style. Plain boxes, merged per surface by the caller. */
export function facadeParts(house: House): FacadeBox[] {
  const front = frontOf(house);
  if (!front) return [];
  const style = facadeStyle(house);
  const common = [...gateLeaf(house, style), ...lamps(house, front)];
  switch (style) {
    case "classic":
      return [...common, ...classicDetails(house, front)];
    case "mediterranean":
      return [...common, ...windowSurrounds(house, front), ...tileCanopies(house, front), ...parapetCap(house, front, "clayTile")];
    case "industrial":
      return [...common, ...frameBox(house, front, "frame"), ...doorCanopy(house, front, "frame"), ...slatCladding(house, front, SLAT.maxPanel * 0.5)];
    case "contemporary-dark":
      return [...common, ...frameBox(house, front, "trim"), ...slatCladding(house, front, SLAT.maxPanel * 1.4)];
    case "warm-minimal":
      return [...common, ...stoneStrip(house, front), ...slatCladding(house, front, SLAT.maxPanel * 0.6)];
    case "modern":
      return [...common, ...stoneStrip(house, front), ...slatCladding(house, front, SLAT.maxPanel), ...frameBox(house, front)];
  }
}
