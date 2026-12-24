import type { ReactNode } from "react";
import type { House, Opening, Room, TestResult } from "@/core/contracts";
import { classNames } from "@/ui";
import { formatFeet, formatMetres } from "@/ui/units";
import { doorSwing, type FlipY, flipFor, isOutdoor, openingEnds, toPoints } from "./drawing";

const WALL = 0.14;
const MARGIN = 0.9;
const TEXT = 0.32;
const SMALL_TEXT = 0.25;
const MIN_LABEL_DEPTH = 1;
const NARROW_ROOM = 2;

interface PlanDrawingProps {
  house: House;
  floor: number;
  /** Draws the evidence for this test on the plan. */
  test?: TestResult | null;
  className?: string;
  /** Shows only part of the plan: x, y, width and height in drawing metres. */
  crop?: [number, number, number, number];
  /** Extra drawing on top, in drawing metres. */
  children?: ReactNode;
}

const ROOM_FILL: Record<Room["privacy"], string> = { public: "fill-sand-100", family: "fill-white", private: "fill-navy-50" };

function RoomShape({ room, flip, highlight }: { room: Room; flip: FlipY; highlight: "problem" | "fixed" | null }) {
  const fill = highlight === "problem" ? "fill-problem/25" : highlight === "fixed" ? "fill-fixed/20" : isOutdoor(room) ? "fill-sand-50" : ROOM_FILL[room.privacy];
  return (
    <rect x={room.x} y={flip(room.y + room.d)} width={room.w} height={room.d} strokeWidth={isOutdoor(room) ? WALL / 3 : WALL}
      className={classNames(fill, isOutdoor(room) ? "stroke-navy-300" : "stroke-navy-500")} />
  );
}

function RoomLabel({ room, flip }: { room: Room; flip: FlipY }) {
  if (room.d < MIN_LABEL_DEPTH) return null;
  const x = room.x + room.w / 2, y = flip(room.y + room.d / 2);
  const narrow = room.w < NARROW_ROOM;
  return (
    <text textAnchor="middle" paintOrder="stroke" strokeWidth={0.14} strokeLinejoin="round" className="pointer-events-none fill-navy-900 stroke-white/85">
      <tspan x={x} y={y - 0.12} fontSize={TEXT} fontWeight={600}>{room.label}</tspan>
      {narrow
        ? [formatFeet(room.w), `× ${formatFeet(room.d)}`].map((line, i) => <tspan key={line} x={x} y={y + 0.22 + i * 0.3} fontSize={SMALL_TEXT}>{line}</tspan>)
        : (
          <>
            <tspan x={x} y={y + 0.24} fontSize={SMALL_TEXT}>{formatFeet(room.w)} × {formatFeet(room.d)}</tspan>
            <tspan x={x} y={y + 0.55} fontSize={SMALL_TEXT} className="fill-navy-400">{room.w.toFixed(1)} × {room.d.toFixed(1)} m</tspan>
          </>
        )}
    </text>
  );
}

function OpeningShape({ opening, house, flip }: { opening: Opening; house: House; flip: FlipY }) {
  const [[x1, y1], [x2, y2]] = openingEnds(opening);
  const line = { x1, y1: flip(y1), x2, y2: flip(y2) };
  const served = house.rooms.find(({ id }) => id === opening.between[1]);
  return (
    <g>
      <line {...line} strokeWidth={WALL * 1.3} className="stroke-white" />
      {opening.kind === "window" && <line {...line} strokeWidth={WALL} className="stroke-navy-300" />}
      {opening.kind === "window" && <line {...line} strokeWidth={WALL / 3} className="stroke-white" />}
      {opening.screen !== "none" && <line {...line} strokeWidth={WALL * 2.2} strokeDasharray="0.07 0.07" className="stroke-sand-700" />}
      {opening.kind === "door" && <path d={doorSwing(opening, served, flip)} fill="none" strokeWidth={0.05} className="stroke-navy-400" />}
    </g>
  );
}

function Evidence({ test, flip }: { test: TestResult; flip: FlipY }) {
  const stroke = test.status === "fail" ? "stroke-problem" : "stroke-fixed";
  const { path, rays } = test.evidence;
  return (
    <g>
      {rays?.map(({ from, to, blocked }, index) => (
        <line key={index} x1={from[0]} y1={flip(from[1])} x2={to[0]} y2={flip(to[1])} strokeWidth={0.05}
          strokeDasharray={blocked ? "0.12 0.12" : undefined} className={blocked ? "stroke-navy-300" : "stroke-problem"} />
      ))}
      {path && <polyline points={toPoints(path, flip)} fill="none" strokeWidth={0.13} strokeLinejoin="round" strokeDasharray="0.3 0.16" className={stroke} />}
    </g>
  );
}

/** The floor plan, drawn straight from the house. */
export function PlanDrawing({ house, floor, test, className, crop, children }: PlanDrawingProps) {
  const { width, depth } = house.plot;
  const flip = flipFor(depth);
  const rooms = house.rooms.filter((room) => room.floor === floor);
  const openings = house.openings.filter((opening) => opening.floor === floor);
  const flagged = new Set(test?.evidence.roomIds);
  const tone = test?.status === "fail" ? "problem" : test?.status === "pass" ? "fixed" : null;
  const showEvidence = test && (rooms.some(({ id }) => flagged.has(id)) || (test.evidence.path && floor === 0));
  return (
    <svg viewBox={(crop ?? [-MARGIN, -MARGIN / 2, width + MARGIN * 2, depth + MARGIN * 1.7]).join(" ")} role="img"
      aria-label={`${floor === 0 ? "Ground floor" : "Upper floor"} plan with ${rooms.length} spaces`} className={classNames("h-full w-full", className)}>
      <rect x={0} y={0} width={width} height={depth} strokeWidth={0.05} strokeDasharray="0.25 0.15" className="fill-white stroke-navy-300" />
      {[...rooms].sort((a, b) => Number(isOutdoor(b)) - Number(isOutdoor(a))).map((room) => (
        <RoomShape key={room.id} room={room} flip={flip} highlight={flagged.has(room.id) ? tone : null} />
      ))}
      {openings.map((opening) => <OpeningShape key={opening.id} opening={opening} house={house} flip={flip} />)}
      {showEvidence && <Evidence test={test} flip={flip} />}
      {rooms.map((room) => <RoomLabel key={room.id} room={room} flip={flip} />)}
      {children}
      {!crop && <text x={width / 2} y={depth + 0.45} textAnchor="middle" fontSize={TEXT} fontWeight={600} className="fill-sand-900">Road side</text>}
      {!crop && <text x={width / 2} y={depth + 0.82} textAnchor="middle" fontSize={SMALL_TEXT} className="fill-navy-400">
        {formatFeet(width)} × {formatFeet(depth)} ({formatMetres(width)} × {formatMetres(depth)})
      </text>}
    </svg>
  );
}
