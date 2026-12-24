import type { Rect } from "./sheet";

const mirrored = (draw: (side: 1 | -1) => string) => draw(-1) + draw(1);

/** A car from above, nose up, at its real length and width. */
export function CarSymbol({ x, y, w, h }: Rect) {
  const a = w / 2;
  return (
    <g transform={`translate(${x + a} ${y})`} className="stroke-navy-400">
      <path className="stroke-navy-900" d={mirrored((s) => `M${s * (a - 0.01)} 1.6L${s * (a + 0.14)} 1.68L${s * (a + 0.11)} 1.82L${s * (a - 0.01)} 1.8`)} />
      <path strokeWidth={0.028} className="stroke-navy-900" d={`M${-a + 0.12} .35Q${-a + 0.2} .04 0 0Q${a - 0.2} .04 ${a - 0.12} .35L${a} 1.1V${h - 0.75}Q${a} ${h - 0.06} ${a - 0.35} ${h - 0.03}Q0 ${h + 0.03} ${-a + 0.35} ${h - 0.03}Q${-a} ${h - 0.06} ${-a} ${h - 0.75}V1.1Z`} />
      <path className="fill-navy-50" d={`M${-a + 0.13} 1.45Q0 1.02 ${a - 0.13} 1.45L${a - 0.29} 2Q0 1.82 ${-a + 0.29} 2Z`} />
      <path d={`M${-a + 0.29} 2Q0 1.82 ${a - 0.29} 2V3.3Q0 3.42 ${-a + 0.29} 3.3Z`} />
      <path className="fill-navy-50" d={`M${-a + 0.29} 3.3Q0 3.42 ${a - 0.29} 3.3L${a - 0.17} 3.8Q0 3.95 ${-a + 0.17} 3.8Z`} />
      <path fill="none" d={mirrored((s) => `M${s * (a - 0.1)} 1.62L${s * (a - 0.23)} 2.1V3.2L${s * (a - 0.1)} 3.6M${s * (a - 0.23)} 2.62H${s * (a - 0.02)}M${s * (a - 0.3)} .3Q${s * (a - 0.42)} .9 ${s * (a - 0.3)} 1.22M${s * (a - 0.17)} .3L${s * (a - 0.42)} .12`)} />
    </g>
  );
}
