import type { House, Opening } from "@/core/contracts";
import { BOUNDARY_WALL_HEIGHT, GEOMETRY_TOLERANCE, OUTDOOR_ROOM_TYPES, PARAPET_HEIGHT, WALL_THICKNESS } from "./constants";
import { acrossWall, allOpenings, alongWall } from "./openings";
import { near } from "./rect";
import { buildWalls, type Wall, type WallKind } from "./walls";

/** A solid box of wall, ready to draw. `bottom` and `top` are heights above the ground. */
export interface WallPiece {
  wallId: string;
  kind: WallKind;
  floor: number;
  axis: Opening["axis"];
  at: number;
  from: number;
  to: number;
  bottom: number;
  top: number;
  /** Whether an indoor room touches the [negative, positive] face, which decides its finish. */
  indoorSides: [boolean, boolean];
}

export function wallHeight(kind: WallKind, storeyHeight: number): number {
  if (kind === "boundary") return BOUNDARY_WALL_HEIGHT;
  if (kind === "parapet") return PARAPET_HEIGHT;
  return storeyHeight;
}

/** Openings that sit in this wall, clipped to it and sorted along it. */
export function openingsInWall(wall: Wall, openings: Opening[]): (Opening & { from: number; to: number })[] {
  return openings
    .filter((o) => o.floor === wall.floor && o.axis === wall.axis && near(acrossWall(o), wall.at))
    .filter((o) => alongWall(o) > wall.from - GEOMETRY_TOLERANCE && alongWall(o) < wall.to + GEOMETRY_TOLERANCE)
    .map((o) => ({ ...o, from: Math.max(wall.from, alongWall(o) - o.width / 2), to: Math.min(wall.to, alongWall(o) + o.width / 2) }))
    .sort((a, b) => a.from - b.from);
}

/** Splits one wall into solid pieces around its doors and windows. */
export function splitWall(wall: Wall, openings: Opening[], storeyHeight: number): WallPiece[] {
  const bottom = wall.floor * storeyHeight;
  const top = bottom + wallHeight(wall.kind, storeyHeight);
  const piece = (from: number, to: number, low = bottom, high = top): WallPiece => ({
    wallId: wall.id, kind: wall.kind, floor: wall.floor, axis: wall.axis, at: wall.at, from, to,
    bottom: low, top: high, indoorSides: [false, false],
  });
  const pieces: WallPiece[] = [];
  let cursor = wall.from;
  for (const opening of openingsInWall(wall, openings)) {
    if (opening.from > cursor + GEOMETRY_TOLERANCE) pieces.push(piece(cursor, opening.from));
    if (opening.sill > 0) pieces.push(piece(opening.from, opening.to, bottom, bottom + opening.sill));
    if (bottom + opening.head < top - GEOMETRY_TOLERANCE) pieces.push(piece(opening.from, opening.to, bottom + opening.head));
    cursor = Math.max(cursor, opening.to);
  }
  if (wall.to > cursor + GEOMETRY_TOLERANCE) pieces.push(piece(cursor, wall.to));
  return pieces;
}

/**
 * Walls along x own the corners: they grow by half a thickness at each end, and walls along y stop at
 * their face. This closes every corner without two boxes sharing a visible face.
 */
function endAdjustment(wall: Wall, end: number, walls: Wall[], storeyHeight: number): number {
  const half = WALL_THICKNESS / 2;
  if (wall.axis === "x") return half;
  const height = wallHeight(wall.kind, storeyHeight);
  const owner = walls.some((other) => other.axis === "x" && other.floor === wall.floor && near(other.at, end)
    && other.from - GEOMETRY_TOLERANCE <= wall.at && other.to + GEOMETRY_TOLERANCE >= wall.at
    && wallHeight(other.kind, storeyHeight) >= height - GEOMETRY_TOLERANCE);
  return owner ? -half : half;
}

function indoorSides(wall: Wall, piece: WallPiece, indoor: ReadonlySet<string>): [boolean, boolean] {
  const spans = wall.spans.filter((span) => span.to > piece.from + GEOMETRY_TOLERANCE && span.from < piece.to - GEOMETRY_TOLERANCE);
  return [spans.some((span) => indoor.has(span.sides[0])), spans.some((span) => indoor.has(span.sides[1]))];
}

/** Every solid piece of wall in the house, with corners closed. */
export function buildWallPieces(house: House): WallPiece[] {
  const walls = buildWalls(house);
  const openings = allOpenings(house);
  const indoor = new Set(house.rooms.filter((room) => !OUTDOOR_ROOM_TYPES.has(room.type)).map((room) => room.id));
  return walls.flatMap((wall) => {
    const startShift = endAdjustment(wall, wall.from, walls, house.storeyHeight);
    const endShift = endAdjustment(wall, wall.to, walls, house.storeyHeight);
    return splitWall(wall, openings, house.storeyHeight).map((piece) => ({
      ...piece,
      indoorSides: indoorSides(wall, piece, indoor),
      from: near(piece.from, wall.from) ? piece.from - startShift : piece.from,
      to: near(piece.to, wall.to) ? piece.to + endShift : piece.to,
    }));
  });
}
