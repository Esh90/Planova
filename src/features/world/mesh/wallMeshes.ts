import type { BufferGeometry } from "three";
import type { House } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, WALL_THICKNESS, buildWallPieces, type WallPiece } from "@/core/geometry";
import { type BoxFace, QuadBuffer, planBox } from "./quadBuffer";

export interface WallMeshes { interior: BufferGeometry; exterior: BufferGeometry; boundary: BufferGeometry }

/** Which wall side (0 negative, 1 positive) a box face looks at, or null for top, bottom and ends. */
function sideOf(piece: WallPiece, face: BoxFace): 0 | 1 | null {
  if (piece.axis === "x") return face === "+z" ? 0 : face === "-z" ? 1 : null;
  return face === "+x" ? 1 : face === "-x" ? 0 : null;
}

/** Tops of full-height walls are always under a slab, and bottoms always on one. */
function isHidden(piece: WallPiece, face: BoxFace, storeyHeight: number): boolean {
  if (face === "-y") return true;
  const fullTop = (piece.floor + 1) * storeyHeight;
  return face === "+y" && Math.abs(piece.top - fullTop) < GEOMETRY_TOLERANCE;
}

/**
 * Walls in three buffers: painted inside faces, plastered outside faces, and low garden walls.
 * Walls listed in `leaveOut` are drawn by something else, such as glass balustrades.
 */
export function buildWallMeshes(house: House, leaveOut: ReadonlySet<string> = new Set()): WallMeshes {
  const interior = new QuadBuffer();
  const exterior = new QuadBuffer();
  const boundary = new QuadBuffer();
  const half = WALL_THICKNESS / 2;
  for (const piece of buildWallPieces(house).filter((p) => !leaveOut.has(p.wallId))) {
    const [min, max] = piece.axis === "x"
      ? planBox(piece.from, piece.at - half, piece.to, piece.at + half, piece.bottom, piece.top)
      : planBox(piece.at - half, piece.from, piece.at + half, piece.to, piece.bottom, piece.top);
    const low = piece.kind === "boundary" || piece.kind === "parapet";
    const target = (face: BoxFace): QuadBuffer | null => {
      if (isHidden(piece, face, house.storeyHeight)) return null;
      if (low) return boundary;
      const side = sideOf(piece, face);
      if (side === null) return piece.kind === "interior" ? interior : exterior;
      return piece.indoorSides[side] ? interior : exterior;
    };
    for (const buffer of [interior, exterior, boundary]) {
      buffer.addBox(min, max, (face) => target(face) === buffer);
    }
  }
  return { interior: interior.toGeometry(), exterior: exterior.toGeometry(), boundary: boundary.toGeometry() };
}
