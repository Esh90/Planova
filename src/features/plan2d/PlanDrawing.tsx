import { useId, useMemo } from "react";
import type { CarModel, House, Room, TestResult } from "@/core/contracts";
import { classNames } from "@/ui";
import { CarSymbol } from "./CarSymbol";
import { flipFor, isOutdoor } from "./drawing";
import { Evidence } from "./Evidence";
import { Furniture } from "./FurnitureSymbols";
import type { RoomLabel } from "./labels";
import { planOf } from "./planOf";
import { Compass, SizeChain, TitleBlock } from "./SheetMarks";
import { HatchPattern, OpeningShape, WallShapes } from "./WallsAndOpenings";

interface PlanDrawingProps {
  house: House;
  floor: number;
  title: string;
  cars?: CarModel[];
  /** Draws the evidence for this test on the plan. */
  test?: TestResult | null;
  /** For phones: larger names, and only the size of the whole plot. */
  compact?: boolean;
  /** The plan draws itself when it appears. */
  drawn?: boolean;
  focusId?: string | null;
  onFocus?: (roomId: string | null) => void;
}

const LINE = 0.018;
const TILE = 0.6;
const TILED = new Set<Room["type"]>(["porch", "kitchen", "washroom"]);
/** Walls come first, then furniture, then words and sizes. */
const DELAY_MS = { furniture: 700, words: 1100 };

function Label({ label: { x, y, name, size, nameHeight, sizeHeight }, tinted }: { label: RoomLabel; tinted: boolean }) {
  return (
    <text textAnchor="middle" paintOrder="stroke" strokeWidth={nameHeight * 0.3} strokeLinejoin="round" className={classNames("fill-navy-900", tinted ? "stroke-none" : "stroke-white")}>
      {name.map((line, i) => <tspan key={line} x={x} y={y + nameHeight * (0.9 + i * 1.14)} fontSize={nameHeight} fontWeight={600}>{line}</tspan>)}
      {size && <tspan x={x} y={y + nameHeight * name.length * 1.14 + sizeHeight} fontSize={sizeHeight} className="fill-navy-400">{size}</tspan>}
    </text>
  );
}

/** The floor plan as an architect would draw it, straight from the house. Furniture only shows the scale. */
export function PlanDrawing({ house, floor, title, cars, test, compact = false, drawn = false, focusId = null, onFocus }: PlanDrawingProps) {
  const id = useId();
  const { width, depth, bearingDeg } = house.plot;
  const plan = useMemo(() => planOf(house, floor, cars, compact), [house, floor, cars, compact]);
  const { unit, rooms, kerb } = plan;
  const flip = flipFor(depth);
  const flagged = new Set(test?.evidence.roomIds);
  const tone = test?.status === "fail" ? "fill-problem/20" : test?.status === "pass" ? "fill-fixed/15" : null;
  const showEvidence = test && (rooms.some(({ room }) => flagged.has(room.id)) || (test.evidence.path && floor === 0));
  const appear = (delay: number) => ({
    style: drawn ? { transitionDelay: `${delay}ms` } : undefined,
    className: classNames(drawn && "transition-opacity duration-700 starting:opacity-0 motion-reduce:transition-none"),
  });
  const margin = compact ? { left: 1.15, right: 0.45, top: 0.95 } : { left: 5.95, right: 5.95, top: 1.8 };
  const view = { x: -margin.left * unit, y: -margin.top * unit, w: width + (margin.left + margin.right) * unit, h: kerb + (margin.top + 0.25) * unit };
  const road = { from: view.x + 0.1 * unit, to: view.x + view.w - 0.1 * unit };
  return (
    <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label={`${title} with ${rooms.length} spaces`}
      strokeWidth={LINE * unit} strokeLinejoin="round" strokeLinecap="round" className="block h-full w-full [&_text]:pointer-events-none">
      <defs>
        <HatchPattern id={`${id}-hatch`} />
        <pattern id={`${id}-tile`} width={TILE} height={TILE} patternUnits="userSpaceOnUse"><path d={`M${TILE} 0H0V${TILE}`} fill="none" className="stroke-navy-50" /></pattern>
      </defs>
      {rooms.map(({ room, x, y, w, h }) => (
        <g key={room.id}>
          <rect x={x} y={y} width={w} height={h} className={room.type === "yard" ? "fill-sand-50" : "fill-white"} />
          {TILED.has(room.type) && <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-tile)`} />}
          {flagged.has(room.id) && tone && <rect x={x} y={y} width={w} height={h} className={tone} />}
          {focusId === room.id && <rect x={x} y={y} width={w} height={h} className="fill-sand-300/70" />}
          {isOutdoor(room) && room.type === "terrace" && <rect x={x} y={y} width={w} height={h} fill="none" strokeWidth={0.05} className="stroke-navy-900" />}
        </g>
      ))}
      <rect width={width} height={depth} fill="none" strokeWidth={0.035 * unit} strokeDasharray={[0.34, 0.09, 0.05, 0.09].map((dash) => dash * unit).join(" ")} className="stroke-sand-700" />
      <g style={appear(DELAY_MS.furniture).style} className={classNames("fill-white stroke-navy-400", appear(DELAY_MS.furniture).className)}>
        {rooms.flatMap(({ room, pieces }) => pieces.map((piece, i) => <Furniture key={`${room.id}-${i}`} piece={piece} />))}
        {plan.parked.map((car, i) => <CarSymbol key={i} {...car} />)}
      </g>
      <WallShapes walls={plan.walls} hatchId={`${id}-hatch`} drawn={drawn} />
      <g {...appear(DELAY_MS.furniture)}>{plan.openings.map((opening) => <OpeningShape key={opening.id} opening={opening} />)}</g>
      <g {...appear(DELAY_MS.words)}>
        {plan.chains.map((chain) => <SizeChain key={`${chain.side}${chain.line}`} chain={chain} plot={house.plot} text={plan.text.chain} unit={unit} />)}
        {plan.entrance && (
          <g className="fill-sand-700" transform={`translate(${plan.entrance.x + plan.entrance.w / 2} ${plan.entrance.y + plan.entrance.h})`}>
            <path d={`M0 ${0.22 * unit}l${0.15 * unit} ${0.26 * unit}h${-0.3 * unit}Z`} />
            {!compact && <text x={(plan.carOnRight ? -0.27 : 0.27) * unit} y={0.46 * unit} textAnchor={plan.carOnRight ? "end" : "start"} fontSize={0.225 * unit} fontWeight={500}>Entrance</text>}
          </g>
        )}
        <path d={`M${road.from} ${kerb}H${road.to}`} strokeWidth={0.03 * unit} className="stroke-navy-400" />
        <path d={`M${road.from} ${kerb + 0.12 * unit}H${road.to}`} className="stroke-navy-100" />
        <text x={plan.roadSideX} y={kerb - 0.5 * unit} textAnchor="middle" fontSize={plan.text.chain} className="fill-navy-400 font-medium">Road side</text>
        {!compact && <Compass x={-4.55 * unit} y={0.35 * unit} bearingDeg={bearingDeg} unit={unit} />}
        {!compact && <TitleBlock x={-5.35 * unit} y={depth - 1.3 * unit} title={title} plot={house.plot} unit={unit} />}
        {!compact && ["Concept plan.", "Not for construction."].map((line, i) => (
          <text key={line} x={width + 2.15 * unit} y={depth + (i * 0.3 - 0.58) * unit} fontSize={0.215 * unit} className="fill-navy-400">{line}</text>
        ))}
      </g>
      {showEvidence && <Evidence test={test} flip={flip} />}
      <g {...appear(DELAY_MS.words)}>{rooms.map(({ room, label }) => label && <Label key={room.id} label={label} tinted={focusId === room.id || flagged.has(room.id)} />)}</g>
      {onFocus && rooms.map(({ room, x, y, w, h }) => (
        <rect key={room.id} x={x} y={y} width={w} height={h} className="fill-transparent" onPointerEnter={() => onFocus(room.id)} onPointerLeave={() => onFocus(null)} />
      ))}
    </svg>
  );
}
