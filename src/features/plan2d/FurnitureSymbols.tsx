import { type FurnitureKind, isFlat, type Piece } from "./placing";
import type { SheetSide } from "./sheet";

/** Symbols are drawn in metres with their back on y = 0, centred on x, facing down the sheet. Line width comes from the parent. */
interface SymbolProps { width: number; depth: number }

function Box({ x, y, w, h, r = 0, className }: { x: number; y: number; w: number; h: number; r?: number; className?: string }) {
  return <rect x={x} y={y} width={w} height={h} rx={r} className={className} />;
}
const range = (count: number) => Array.from({ length: Math.max(0, count) }, (_, i) => i);

function Bed({ width, depth, pillows }: SymbolProps & { pillows: 1 | 2 }) {
  const wide = pillows === 2 ? 1.6 : 1.4, half = wide / 2;
  const hasSides = width > wide + 0.1;
  return (
    <>
      {hasSides && [-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * (half + 0.22)} 0)`}><Box x={-0.21} y={0} w={0.42} h={0.4} r={0.02} /><circle cy={0.2} r={0.12} /><circle cy={0.2} r={0.03} /></g>
      ))}
      <Box x={-half} y={0} w={wide} h={depth} r={0.05} />
      <Box x={-half} y={0} w={wide} h={0.07} r={0.02} className="fill-navy-400" />
      {(pillows === 2 ? [-wide / 4, wide / 4] : [0]).map((x) => <Box key={x} x={x - 0.3} y={0.14} w={0.6} h={0.36} r={0.1} />)}
      <path d={`M${-half} .72H${half}M${-half} .95H${half}M${half - 0.55} .95L${half} 1.5`} fill="none" />
    </>
  );
}

const HANGER_GAP = 0.13;
function Wardrobe({ width, depth }: SymbolProps) {
  return (
    <>
      <Box x={-width / 2} y={0} w={width} h={depth} />
      <path fill="none" d={`M${-width / 2 + 0.05} ${depth / 2}H${width / 2 - 0.05}${range(Math.floor((width - 0.2) / HANGER_GAP) + 1).map((i) => `M${-width / 2 + 0.11 + i * HANGER_GAP} .09l${((i % 3) - 1) * 0.03} .4`).join("")}`} />
    </>
  );
}

function Sofa({ width, depth }: SymbolProps) {
  const seats = Math.max(1, Math.round((width - 0.36) / 0.6)), seat = (width - 0.36) / seats;
  return (
    <>
      <Box x={-width / 2} y={0} w={width} h={depth} r={0.09} />
      <Box x={-width / 2} y={0} w={width} h={0.2} r={0.07} />
      <Box x={-width / 2} y={0} w={0.18} h={depth} r={0.07} /><Box x={width / 2 - 0.18} y={0} w={0.18} h={depth} r={0.07} />
      {range(seats).map((i) => <Box key={i} x={-width / 2 + 0.18 + i * seat} y={0.2} w={seat} h={0.6} r={0.05} />)}
    </>
  );
}

function Chair() {
  return <><Box x={-0.21} y={0} w={0.42} h={0.42} r={0.07} /><path d="M-.21 .06H.21" /></>;
}

function Desk({ width }: SymbolProps) {
  return <><g transform="translate(0 .84) rotate(180)"><Chair /></g><Box x={-width / 2} y={0} w={width} h={0.5} /><Box x={-0.25} y={0.12} w={0.5} h={0.03} /></>;
}

function Dining({ depth }: SymbolProps) {
  return (
    <g transform={`translate(0 ${depth / 2})`}>
      {[45, 135, 225, 315].map((turn) => <g key={turn} transform={`rotate(${turn}) translate(0 -.8)`}><Chair /></g>)}
      <circle r={0.52} /><circle r={0.47} className="stroke-navy-100" />
    </g>
  );
}

function Plant({ depth }: SymbolProps) {
  return <g transform={`translate(0 ${depth / 2})`}>{range(9).map((i) => <path key={i} d="M0 0Q.09 -.12 0 -.24Q-.09 -.12 0 0" transform={`rotate(${i * 40})`} />)}</g>;
}

function Shower({ width, depth }: SymbolProps) {
  const x = width / 2;
  return <><Box x={-x} y={0} w={width} h={depth} /><path d={`M${-x} 0L${x} ${depth}M${x} 0L${-x} ${depth}`} className="stroke-navy-100" /><circle cy={depth / 2} r={0.06} /></>;
}

function Toilet() {
  return <><path d="M-.17 .17C-.2 .5 -.12 .66 0 .66S.2 .5 .17 .17Z" /><path d="M-.11 .24C-.13 .46 -.08 .57 0 .57S.13 .46 .11 .24Z" /><Box x={-0.2} y={0} w={0.4} h={0.17} r={0.03} /></>;
}

function Basin({ width, depth }: SymbolProps) {
  return <><Box x={-width / 2} y={0} w={width} h={depth} r={0.03} /><ellipse cy={0.26} rx={width * 0.34} ry={0.14} /><circle cy={0.08} r={0.025} /></>;
}

function Sink() {
  return <><Box x={-0.36} y={0.08} w={0.72} h={0.42} r={0.04} /><Box x={-0.31} y={0.13} w={0.3} h={0.32} r={0.05} /><path d="M.04 .16H.31M.04 .24H.31M.04 .32H.31M.04 .4H.31" /></>;
}

function Hob() {
  return <><Box x={-0.3} y={0.05} w={0.6} h={0.5} r={0.02} />{[[-0.15, 0.18], [0.15, 0.18], [-0.15, 0.42], [0.15, 0.42]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r={0.09} /><circle cx={x} cy={y} r={0.04} /></g>)}</>;
}

function Fridge({ width, depth }: SymbolProps) {
  const x = width / 2 - 0.06;
  return <><Box x={-width / 2} y={0} w={width} h={depth} /><path d={`M${-x} .06L${x} ${depth - 0.06}M${x} .06L${-x} ${depth - 0.06}`} /></>;
}

const TREAD = 0.27;
function Stairs({ width, depth }: SymbolProps) {
  return <><Box x={-width / 2} y={0} w={width} h={depth} />{range(Math.ceil(depth / TREAD) - 1).map((i) => <path key={i} d={`M${-width / 2} ${(i + 1) * TREAD}H${width / 2}`} />)}</>;
}

function TableTop({ width, depth }: SymbolProps) {
  return <><Box x={-width / 2} y={0} w={width} h={depth} r={0.04} /><Box x={-width / 2 + 0.06} y={0.06} w={width - 0.12} h={depth - 0.12} r={0.03} className="stroke-navy-100" /></>;
}

const SYMBOLS: Record<FurnitureKind, (props: SymbolProps) => React.ReactNode> = {
  bed: (props) => <Bed {...props} pillows={1} />, sharedBed: (props) => <Bed {...props} pillows={2} />,
  wardrobe: Wardrobe, desk: Desk, sofa: Sofa, coffeeTable: TableTop, dining: Dining, plant: Plant, shelf: Wardrobe,
  tv: ({ width, depth }) => <><Box x={-width / 2} y={0} w={width} h={depth} /><Box x={-width / 2 + 0.1} y={0.06} w={width - 0.2} h={0.04} className="fill-navy-400" /></>,
  counter: ({ width, depth }) => <Box x={-width / 2} y={0} w={width} h={depth} />,
  // Covers the line where two counters meet, so they read as one.
  worktop: ({ width, depth }) => <Box x={-width / 2 + 0.01} y={0.01} w={width - 0.02} h={depth - 0.02} className="stroke-none" />,
  fridge: Fridge, sink: Sink, hob: Hob, shower: Shower, toilet: Toilet, basin: Basin, stairs: Stairs,
};

const TURN: Record<SheetSide, number> = { top: 0, right: 90, bottom: 180, left: -90 };

export function Furniture({ piece: { kind, side, box, width, depth } }: { piece: Piece }) {
  const x = isFlat(side) ? box.x + box.w / 2 : side === "left" ? box.x : box.x + box.w;
  const y = !isFlat(side) ? box.y + box.h / 2 : side === "top" ? box.y : box.y + box.h;
  return <g transform={`translate(${x} ${y}) rotate(${TURN[side]})`}>{SYMBOLS[kind]({ width, depth })}</g>;
}
