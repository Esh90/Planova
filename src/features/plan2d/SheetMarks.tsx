import { classNames } from "@/ui";
import { formatFeet, formatMetres, feetToMetres } from "@/ui/units";
import type { Chain } from "./dimensions";

/** Around the plan, everything is measured in `unit`, which grows with the plot so the text stays the same size on screen. */
interface Scaled { unit: number }

const FIRST_LINE = { top: 0.4, left: 0.55, right: 0.62 };
const NEXT_LINE = { top: 0.48, left: 0.75, right: 0.74 };
const SHORT = 0.62;

export function SizeChain({ chain: { side, line, marks }, plot, text, unit }: Scaled & { chain: Chain; plot: { width: number; depth: number }; text: number }) {
  const out = (FIRST_LINE[side] + line * NEXT_LINE[side]) * unit;
  const at = side === "right" ? plot.width + out : -out;
  const flat = side === "top", tick = 0.07 * unit, over = 0.12 * unit;
  const first = marks[0], last = marks[marks.length - 1];
  const point = (along: number, across: number) => (flat ? `${along} ${across}` : `${across} ${along}`);
  const inner = at + (side === "right" ? -1 : 1) * (line === 0 ? FIRST_LINE[side] - 0.06 : NEXT_LINE[side] * 0.8) * unit;
  return (
    <g>
      <path fill="none" className="stroke-navy-100" d={marks.map((mark) => `M${point(mark, at - tick)}L${point(mark, inner)}`).join("")} />
      <path fill="none" className="stroke-navy-400" d={`M${point(first - over, at)}L${point(last + over, at)}`} />
      <path fill="none" strokeWidth={0.03 * unit} className="stroke-navy-900" d={marks.map((mark) => `M${flat ? mark - tick : at - tick} ${flat ? at + tick : mark + tick}l${tick * 2} ${-tick * 2}`).join("")} />
      <g fontSize={text} strokeWidth={0.1 * unit} strokeLinejoin="round" paintOrder="stroke" className="fill-navy-900 stroke-white">
        {marks.slice(1).map((mark, i) => {
          const length = mark - marks[i], middle = (mark + marks[i]) / 2, label = formatFeet(length);
          if (flat) return length < SHORT * unit ? null : <text key={mark} x={middle} y={at - 0.09 * unit} textAnchor="middle">{label}</text>;
          if (length < SHORT * unit) return <text key={mark} x={at + (side === "left" ? -0.2 : 0.2) * unit} y={middle + text / 3} textAnchor={side === "left" ? "end" : "start"}>{label}</text>;
          return <text key={mark} transform={`translate(${at - 0.09 * unit} ${middle}) rotate(-90)`} textAnchor="middle">{label}</text>;
        })}
      </g>
    </g>
  );
}

const COMPASS = [["N", 0], ["E", 90], ["S", 180], ["W", 270]] as const;

/** Up on the sheet is the direction from the road into the plot, so north turns with the plot. */
export function Compass({ x, y, bearingDeg, unit }: Scaled & { x: number; y: number; bearingDeg: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${unit})`} strokeWidth={0.018} className="fill-white stroke-navy-400">
      <circle r={0.52} /><circle r={0.44} className="stroke-navy-100" />
      <g transform={`rotate(${-bearingDeg})`} className="stroke-navy-900">
        <path d="M0 -.44L.13 .1L0 0Z" className="fill-navy-900" /><path d="M0 -.44L-.13 .1L0 0Z" /><path d="M0 .05V.44" />
      </g>
      {COMPASS.map(([letter, turn]) => {
        const angle = ((turn - bearingDeg) * Math.PI) / 180;
        return <text key={letter} x={Math.sin(angle) * 0.72} y={-Math.cos(angle) * 0.72 + 0.075} textAnchor="middle" fontSize={letter === "N" ? 0.25 : 0.2} className={classNames("stroke-none", letter === "N" ? "fill-navy-900 font-semibold" : "fill-navy-400")}>{letter}</text>;
      })}
    </g>
  );
}

const BAR_PARTS = 4;
/** The bar is 10 feet for a small plot and longer for a large one, always a round number. */
const BAR_LENGTHS = [10, 20, 40];

export function TitleBlock({ x, y, title, plot, unit }: Scaled & { x: number; y: number; title: string; plot: { width: number; depth: number } }) {
  const feet = BAR_LENGTHS.find((length) => feetToMetres(length) >= 2.4 * unit) ?? BAR_LENGTHS[BAR_LENGTHS.length - 1];
  const part = feetToMetres(feet) / BAR_PARTS;
  return (
    <g transform={`translate(${x} ${y})`} className="fill-navy-400">
      <text fontSize={0.31 * unit} letterSpacing={0.02 * unit} className="fill-navy-900 italic">{title.toUpperCase()}</text>
      <text y={0.35 * unit} fontSize={0.225 * unit}>{formatFeet(plot.width)} × {formatFeet(plot.depth)} ({plot.width.toFixed(1)} × {formatMetres(plot.depth)})</text>
      <g strokeWidth={0.018 * unit} className="stroke-navy-900">
        {Array.from({ length: BAR_PARTS }, (_, i) => <rect key={i} x={i * part} y={0.65 * unit} width={part} height={0.09 * unit} className={i % 2 ? "fill-white" : "fill-navy-900"} />)}
      </g>
      {[0, feet / 2, feet].map((mark) => <text key={mark} x={feetToMetres(mark)} y={1.02 * unit} fontSize={0.2 * unit} textAnchor={mark ? "middle" : "start"}>{mark ? `${mark}′` : "0"}</text>)}
    </g>
  );
}
