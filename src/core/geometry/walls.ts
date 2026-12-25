import type { House, Opening } from "@/core/contracts";
import { GEOMETRY_TOLERANCE, OUTDOOR_ROOM_TYPES, OUTSIDE, ROOF } from "./constants";
import { type Rect, roomsOnFloor, subtractAll } from "./rect";

export type WallKind = "interior" | "exterior" | "boundary" | "parapet";

/** A stretch of wall with the same room on each side. Sides are [negative side, positive side]. */
export interface WallSpan { from: number; to: number; sides: [string, string] }

/** One straight run of wall of one kind. Shared walls appear once. */
export interface Wall {
  id: string;
  floor: number;
  /** Direction the wall runs, as in Opening.axis. */
  axis: Opening["axis"];
  /** The fixed coordinate: y for an "x" wall, x for a "y" wall. */
  at: number;
  from: number;
  to: number;
  kind: WallKind;
  spans: WallSpan[];
}

/** A rectangle on one floor that walls are drawn around: a room, or open roof above a lower room. */
export interface Area extends Rect { id: string; outdoor: boolean }

interface Edge { axis: Opening["axis"]; at: number; from: number; to: number; area: Area; positiveSide: boolean }

/** Rooms on this floor, plus the open roof over lower rooms that nothing on this floor covers. */
export function areasOnFloor(house: House, floor: number): Area[] {
  const rooms = roomsOnFloor(house.rooms, floor);
  const areas: Area[] = rooms.map((room) => ({ ...room, outdoor: OUTDOOR_ROOM_TYPES.has(room.type) }));
  if (floor === 0) return areas;
  const below = roomsOnFloor(house.rooms, floor - 1).filter((room) => !OUTDOOR_ROOM_TYPES.has(room.type));
  const roofs = subtractAll(below.map(({ x, y, w, d }) => ({ x, y, w, d })), rooms);
  return [...areas, ...roofs.map((rect) => ({ ...rect, id: ROOF, outdoor: true }))];
}

function edgesOf(area: Area): Edge[] {
  const { x, y, w, d } = area;
  return [
    { axis: "x", at: y, from: x, to: x + w, area, positiveSide: true },
    { axis: "x", at: y + d, from: x, to: x + w, area, positiveSide: false },
    { axis: "y", at: x, from: y, to: y + d, area, positiveSide: true },
    { axis: "y", at: x + w, from: y, to: y + d, area, positiveSide: false },
  ];
}

function kindBetween(a: Area | undefined, b: Area | undefined, floor: number): WallKind | null {
  // A stretch of the line between two rooms' edges, such as across a hall, has no wall.
  if (!a && !b) return null;
  const indoorA = a !== undefined && !a.outdoor;
  const indoorB = b !== undefined && !b.outdoor;
  if (indoorA && indoorB) return a.id === b.id ? null : "interior";
  if (indoorA || indoorB) return "exterior";
  if (a && b) return null;
  return floor === 0 ? "boundary" : "parapet";
}

function uniqueSorted(values: number[]): number[] {
  return [...values].sort((a, b) => a - b).filter((value, i, all) => i === 0 || value - all[i - 1] > GEOMETRY_TOLERANCE);
}

function wallsOnLine(edges: Edge[], floor: number): Wall[] {
  const { axis, at } = edges[0];
  const covers = (edge: Edge, from: number, to: number) =>
    edge.from <= from + GEOMETRY_TOLERANCE && edge.to >= to - GEOMETRY_TOLERANCE;
  const stops = uniqueSorted(edges.flatMap((edge) => [edge.from, edge.to]));
  const walls: Wall[] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const [from, to] = [stops[i], stops[i + 1]];
    const negative = edges.find((edge) => !edge.positiveSide && covers(edge, from, to))?.area;
    const positive = edges.find((edge) => edge.positiveSide && covers(edge, from, to))?.area;
    const kind = kindBetween(negative, positive, floor);
    if (!kind) continue;
    const span: WallSpan = { from, to, sides: [negative?.id ?? OUTSIDE, positive?.id ?? OUTSIDE] };
    const last = walls.at(-1);
    if (last && last.kind === kind && Math.abs(last.to - from) < GEOMETRY_TOLERANCE) {
      last.to = to;
      last.spans.push(span);
    } else {
      const id = `wall-${floor}-${axis}-${at.toFixed(2)}-${from.toFixed(2)}`;
      walls.push({ id, floor, axis, at, from, to, kind, spans: [span] });
    }
  }
  return walls;
}

/** Every wall on one floor. Each room edge becomes wall once, and runs of the same kind are merged. */
export function wallsOnFloor(house: House, floor: number): Wall[] {
  const lines = new Map<string, Edge[]>();
  for (const edge of areasOnFloor(house, floor).flatMap(edgesOf)) {
    const key = `${edge.axis}:${Math.round(edge.at / GEOMETRY_TOLERANCE)}`;
    lines.set(key, [...(lines.get(key) ?? []), edge]);
  }
  return [...lines.values()].flatMap((edges) => wallsOnLine(edges, floor));
}

/** Highest floor that has rooms, plus one for the roof parapets above it. */
export const wallFloors = (house: House): number[] => {
  const top = Math.max(0, ...house.rooms.map((room) => room.floor));
  return Array.from({ length: top + 2 }, (_, floor) => floor);
};

/** Every wall in the house, ground floor first. */
export function buildWalls(house: House): Wall[] {
  return wallFloors(house).flatMap((floor) => wallsOnFloor(house, floor));
}
