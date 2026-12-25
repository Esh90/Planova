import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import type { Surface } from "../materials/surfaces";
import { QuadBuffer } from "../mesh/quadBuffer";
import { type FacadeBox, facadeParts, facadeStyle } from "./facadeParts";
import { glassRails } from "./glassRails";

export interface FacadeMeshes { bySurface: Partial<Record<Surface, BufferGeometry>>; replacedWalls: Set<string> }

/** All facade detail merged into one geometry per surface, plus the walls it replaces. */
export function buildFacadeMeshes(house: House): FacadeMeshes {
  const style = facadeStyle(house);
  const open = style === "modern" || style === "industrial" || style === "contemporary-dark" ? "glass" : style === "mediterranean" ? "bars" : null;
  const rails = open ? glassRails(house, open) : { replaced: new Set<string>(), glass: [], rails: [] };
  const boxes: FacadeBox[] = [...facadeParts(house), ...rails.glass, ...rails.rails];
  const buffers = new Map<Surface, QuadBuffer>();
  for (const part of boxes) {
    const buffer = buffers.get(part.surface) ?? new QuadBuffer();
    buffers.set(part.surface, buffer);
    buffer.addBox(part.min, part.max);
  }
  return {
    bySurface: Object.fromEntries([...buffers].map(([surface, buffer]) => [surface, buffer.toGeometry()])),
    replacedWalls: rails.replaced,
  };
}
