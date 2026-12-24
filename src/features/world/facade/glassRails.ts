import type { House } from "@/core/contracts";
import { buildWallPieces, buildWalls } from "@/core/geometry";
import { planBox } from "../mesh/quadBuffer";
import type { FacadeBox } from "./facadeParts";

/** Glass balustrade sizes in metres. */
const GLASS_HEIGHT = 1.0;
const GLASS_THICKNESS = 0.02;
const RAIL = 0.05;
const CURB = 0.12;

/**
 * Modern terraces get glass balustrades instead of solid parapets. Returns the parapet walls to leave
 * out, and the glass and handrail boxes to draw in their place. Walkers are still stopped there.
 */
export function glassRails(house: House): { replaced: Set<string>; glass: FacadeBox[]; rails: FacadeBox[] } {
  const terraces = new Set(house.rooms.filter((r) => r.type === "terrace").map((r) => r.id));
  const replaced = new Set(buildWalls(house)
    .filter((w) => w.kind === "parapet" && w.spans.some((s) => s.sides.some((id) => terraces.has(id))))
    .map((w) => w.id));
  const glass: FacadeBox[] = [];
  const rails: FacadeBox[] = [];
  for (const p of buildWallPieces(house).filter((piece) => replaced.has(piece.wallId))) {
    const along = (half: number, z0: number, z1: number) => (p.axis === "x"
      ? planBox(p.from, p.at - half, p.to, p.at + half, p.bottom + z0, p.bottom + z1)
      : planBox(p.at - half, p.from, p.at + half, p.to, p.bottom + z0, p.bottom + z1));
    const [cMin, cMax] = along(0.08, 0, CURB);
    const [gMin, gMax] = along(GLASS_THICKNESS / 2, CURB, GLASS_HEIGHT);
    const [rMin, rMax] = along(RAIL / 2, GLASS_HEIGHT, GLASS_HEIGHT + RAIL);
    rails.push({ surface: "metal", min: cMin, max: cMax }, { surface: "metal", min: rMin, max: rMax });
    glass.push({ surface: "glass", min: gMin, max: gMax });
  }
  return { replaced, glass, rails };
}
