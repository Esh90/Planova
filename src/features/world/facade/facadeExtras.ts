import type { House, Opening } from "@/core/contracts";
import { near } from "@/core/geometry";
import type { Surface } from "../materials/surfaces";
import { type FacadeBox, type Front, box } from "./facadeKit";

/** Detail sizes in metres, our own design choices. */
const SURROUND = { width: 0.12, projection: 0.06 };
const CANOPY = { overhang: 0.25, projection: 0.62, steps: 3, stepRise: 0.07, gap: 0.12, bracket: 0.08 };
const CAP = { projection: 0.22, height: 0.12 };
const STEEL = { overhang: 0.5, projection: 1.1, thickness: 0.08, gap: 0.25 };

const frontOpenings = (house: House, front: Front, kinds: Opening["kind"][]) =>
  house.openings.filter((o) => kinds.includes(o.kind) && o.axis === "x" && near(o.center[1], front.line));

/** Moulded surrounds round every front window. */
export function windowSurrounds(house: House, front: Front): FacadeBox[] {
  return frontOpenings(house, front, ["window"]).flatMap((w) => {
    const base = w.floor * house.storeyHeight;
    const s = SURROUND.width;
    const [a, b] = [w.center[0] - w.width / 2 - s, w.center[0] + w.width / 2 + s];
    const [low, high] = [base + w.sill - s, base + w.head + s];
    const y0 = front.face - SURROUND.projection;
    return [
      box("trim", a, y0, b, front.face, high - s, high), box("trim", a, y0, b, front.face, low, low + s),
      box("trim", a, y0, a + s, front.face, low, high), box("trim", b - s, y0, b, front.face, low, high),
    ];
  });
}

/**
 * Little terracotta-tiled canopies over front windows and the door, stepped like courses of tiles,
 * on two small brackets.
 */
export function tileCanopies(house: House, front: Front): FacadeBox[] {
  return frontOpenings(house, front, ["window", "door"]).flatMap((o) => {
    const base = o.floor * house.storeyHeight + o.head + CANOPY.gap;
    const [a, b] = [o.center[0] - o.width / 2 - CANOPY.overhang, o.center[0] + o.width / 2 + CANOPY.overhang];
    const parts: FacadeBox[] = [];
    for (let i = 0; i < CANOPY.steps; i++) {
      const reach = CANOPY.projection * (1 - i / CANOPY.steps);
      parts.push(box("clayTile", a, front.face - reach, b, front.face, base + i * CANOPY.stepRise, base + (i + 1) * CANOPY.stepRise));
    }
    for (const x of [a + 0.05, b - 0.05 - CANOPY.bracket]) {
      parts.push(box("trim", x, front.face - CANOPY.projection * 0.8, x + CANOPY.bracket, front.face, base - 0.2, base));
    }
    return parts;
  });
}

/** A tiled coping along the top of the front parapet. */
export function parapetCap(house: House, front: Front, surface: Surface): FacadeBox[] {
  const rooms = front.rooms.filter((r) => r.floor === 0);
  if (rooms.length === 0) return [];
  const [x0, x1] = [Math.min(...rooms.map((r) => r.x)), Math.max(...rooms.map((r) => r.x + r.w))];
  return [box(surface, x0, front.face - CAP.projection, x1, front.face + 0.1, front.top, front.top + CAP.height)];
}

/** A flat steel canopy over the front door, standing out from the wall. */
export function doorCanopy(house: House, front: Front, surface: Surface): FacadeBox[] {
  const door = house.openings.find((o) => o.id === "d-main");
  if (!door) return [];
  const z = door.head + STEEL.gap;
  const [a, b] = [door.center[0] - door.width / 2 - STEEL.overhang, door.center[0] + door.width / 2 + STEEL.overhang];
  return [box(surface, a, front.face - STEEL.projection, b, front.face, z, z + STEEL.thickness)];
}
