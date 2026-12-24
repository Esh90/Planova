import type { House } from "@/core/contracts";
import { buildWallPieces, buildWalls } from "@/core/geometry";
import { planBox } from "../mesh/quadBuffer";
import type { FacadeBox } from "./facadeParts";

/** Glass balustrade sizes in metres. */
const GLASS_HEIGHT = 1.0;
const GLASS_THICKNESS = 0.02;
const RAIL = 0.05;
const CURB = 0.12;
/** Wrought-iron balustrades: thin bars at this spacing. */
const BAR = { spacing: 0.12, size: 0.022 };

/**
 * Terraces get open balustrades instead of solid parapets: glass for modern styles, iron bars for
 * Mediterranean. Returns the parapet walls to leave out, and the boxes to draw in their place.
 * Walkers are still stopped there.
 */
export function glassRails(house: House, kind: "glass" | "bars" = "glass"): { replaced: Set<string>; glass: FacadeBox[]; rails: FacadeBox[] } {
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
    if (kind === "glass") glass.push({ surface: "glass", min: gMin, max: gMax });
    else {
      for (let a = p.from + BAR.spacing / 2; a < p.to; a += BAR.spacing) {
        const [bMin, bMax] = p.axis === "x"
          ? planBox(a - BAR.size / 2, p.at - BAR.size / 2, a + BAR.size / 2, p.at + BAR.size / 2, p.bottom + CURB, p.bottom + GLASS_HEIGHT)
          : planBox(p.at - BAR.size / 2, a - BAR.size / 2, p.at + BAR.size / 2, a + BAR.size / 2, p.bottom + CURB, p.bottom + GLASS_HEIGHT);
        rails.push({ surface: "metal", min: bMin, max: bMax });
      }
    }
  }
  return { replaced, glass, rails };
}
