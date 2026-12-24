import { classNames } from "@/ui";
import type { SheetOpening, Walls } from "./sheet";

const OUTLINE = 0.045;
const LEAF = 0.045;
/** How far a cut reaches past the wall, to cover its outline. */
const CUT = 0.025;

const HATCH = 0.11;
export function HatchPattern({ id }: { id: string }) {
  return (
    <pattern id={id} width={HATCH} height={HATCH} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width={HATCH} height={HATCH} className="fill-white" /><path d={`M0 0V${HATCH}`} strokeWidth={0.045} className="stroke-navy-900" />
    </pattern>
  );
}

/** Outside walls are hatched and inside walls solid, as on an architect's drawing. */
export function WallShapes({ walls, hatchId, drawn }: { walls: Walls; hatchId: string; drawn: boolean }) {
  const rect = ({ x, y, w, h }: Walls["outer"][number]) => ({ x, y, width: w, height: h });
  return (
    <g>
      <g className="fill-navy-900">{walls.inner.map((wall, i) => <rect key={i} {...rect(wall)} />)}</g>
      {/* All outlines first, then all fills, so walls that meet read as one. */}
      <g fill="none" strokeWidth={OUTLINE} className="stroke-navy-900">
        {walls.outer.map((wall, i) => (
          <rect key={i} {...rect(wall)} pathLength={1}
            className={classNames(drawn && "[stroke-dasharray:1] [stroke-dashoffset:0] [transition:stroke-dashoffset_1100ms_ease-in-out] starting:[stroke-dashoffset:1] motion-reduce:transition-none")} />
        ))}
      </g>
      <g fill={`url(#${hatchId})`}>{walls.outer.map((wall, i) => <rect key={i} {...rect(wall)} />)}</g>
    </g>
  );
}

function Door({ gap: { x, y, w, h }, axis, inward }: SheetOpening) {
  // Every door is hinged on its left end, or on the end nearest the road.
  const size = axis === "x" ? w : h, flat = axis === "x";
  const from = flat ? (inward > 0 ? y + h : y) : inward > 0 ? x + w : x;
  const tip = from + inward * size;
  const sweep = inward > 0 ? 0 : 1;
  const leaf = flat ? { x, y: Math.min(from, tip), width: LEAF, height: size } : { x: Math.min(from, tip), y: y + h - LEAF, width: size, height: LEAF };
  return (
    <>
      <path fill="none" className="stroke-navy-400" d={flat ? `M${x} ${tip}A${size} ${size} 0 0 ${sweep} ${x + w} ${from}` : `M${tip} ${y + h}A${size} ${size} 0 0 ${sweep} ${from} ${y}`} />
      <rect {...leaf} />
    </>
  );
}

export function OpeningShape({ opening }: { opening: SheetOpening }) {
  const { gap: { x, y, w, h }, axis, kind, screen, outer } = opening;
  const flat = axis === "x";
  const cut = flat ? { x, y: y - CUT, width: w, height: h + CUT * 2 } : { x: x - CUT, y, width: w + CUT * 2, height: h };
  /** A line along the wall, `at` a share of the wall's thickness. */
  const along = (at: number) => (flat ? `M${x} ${y + h * at}H${x + w}` : `M${x + w * at} ${y}V${y + h}`);
  const ends = flat ? `M${x} ${y}V${y + h}M${x + w} ${y}V${y + h}` : `M${x} ${y}H${x + w}M${x} ${y + h}H${x + w}`;
  return (
    <g className="fill-white stroke-navy-900">
      <rect {...cut} className="stroke-none" />
      {kind === "window" && <><rect x={x} y={y} width={w} height={h} /><path d={along(0.4) + along(0.6)} /></>}
      {kind === "open" && <path d={along(0.5)} strokeDasharray="0.08 0.06" className="stroke-navy-400" />}
      {kind === "door" && <><path d={ends + (outer ? along(opening.inward > 0 ? 0 : 1) : "")} /><Door {...opening} /></>}
      {screen !== "none" && <path d={along(0.5)} strokeWidth={Math.min(w, h) * 1.5} strokeDasharray="0.07 0.07" className="stroke-sand-700" />}
    </g>
  );
}
