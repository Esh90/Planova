import { CAR_GAP, CAR_SIZES } from "@/core/family-tests/constants";
import { sampleHouse } from "@/core/fixtures";
import { PlanDrawing } from "@/features/plan2d/PlanDrawing";
import { formatMetres } from "@/ui/units";
import { sampleResult } from "./sample";

/** All three drawings share this shape, so they line up. */
const FRAME = "aspect-[5/4]";

export function GuestDrawing() {
  return <PlanDrawing house={sampleHouse} floor={0} test={sampleResult("guestPrivacy")} crop={[-0.9, 1.3, 9.4, 7.52]} className={FRAME} />;
}

function Dimension({ x, from, to, label, className }: { x: number; from: number; to: number; label: string; className: string }) {
  return (
    <g className={className} stroke="currentColor" strokeWidth={0.05}>
      <path d={`M${x} ${from}V${to}M${x - 0.18} ${from}h0.36M${x - 0.18} ${to}h0.36`} />
      <text x={x + 0.25} y={(from + to) / 2} fontSize={0.42} fontWeight={600} stroke="none" fill="currentColor">{label}</text>
    </g>
  );
}

/** The sample porch with a typical sedan parked nose-in, to scale. */
export function CarDrawing() {
  const { length, width } = CAR_SIZES.sedan;
  const { measured } = sampleResult("carFit");
  const wall = sampleHouse.plot.depth - 3.9;
  const x = 0.9, y = wall + CAR_GAP;
  return (
    <PlanDrawing house={sampleHouse} floor={0} crop={[-0.9, wall - 1.1, 9.4, 7.52]} className={FRAME}>
      <rect x={-0.1} y={wall + 0.08} width={7.8} height={3.86} className="fill-sand-50" />
      <g strokeWidth={0.06} className="fill-navy-100 stroke-navy-500">
        <rect x={x} y={y} width={width} height={length} rx={0.45} />
        <rect x={x + 0.2} y={y + 1.25} width={width - 0.4} height={0.7} rx={0.16} className="fill-white" />
        <rect x={x + 0.2} y={y + 3.55} width={width - 0.4} height={0.5} rx={0.16} className="fill-white" />
        <path d={`M${x + 0.2} ${y + 1.95}V${y + 3.55}M${x + width - 0.2} ${y + 1.95}V${y + 3.55}`} />
      </g>
      <path d={`M-0.9 ${sampleHouse.plot.depth}H8.5`} strokeWidth={0.05} strokeDasharray="0.25 0.15" className="stroke-navy-400" />
      {measured && <Dimension x={3.5} from={wall} to={wall + measured.value} label={formatMetres(measured.value)} className="text-navy-500" />}
      {measured && <Dimension x={5.4} from={wall} to={wall + measured.target} label={`needs ${formatMetres(measured.target)}`} className="text-problem" />}
    </PlanDrawing>
  );
}

/** A section through the street, to show the idea. The real test measures your own plan. */
export function NeighbourDrawing() {
  return (
    <svg viewBox="0 1.9 20 16" role="img" aria-label="A neighbour's upstairs window looking across the street into a bedroom" className={`w-full ${FRAME}`}>
      <path d="M0 13.2H20V18H0z" className="fill-sand-200" />
      <path d="M1 6.6H6.4V13.2H1zM1 9.9H6.4" strokeWidth={0.28} className="fill-navy-50 stroke-navy-300" />
      <path d="M12.6 6.6H19.2V13.2H12.6zM12.6 9.9H19.2" strokeWidth={0.32} className="fill-white stroke-navy-500" />
      <path d="M6.4 8.4L18.95 7.3V9.72L6.4 8.4z" className="fill-problem/20" />
      <path d="M6.4 8.4L18.95 7.3M6.4 8.4L18.95 9.72" strokeWidth={0.09} className="stroke-problem" />
      <path d="M6.4 7.7V9.1M12.6 7.75V9.15" strokeWidth={0.42} className="stroke-white" />
      <path d="M6.4 7.7V9.1M12.6 7.75V9.15" strokeWidth={0.14} className="stroke-navy-400" />
      <path d="M14.8 9.72V9.1H18.3V9.72M18.3 9.1V8.5" strokeWidth={0.2} strokeLinecap="round" fill="none" className="stroke-navy-500" />
      <circle cx={5.6} cy={8.3} r={0.36} className="fill-navy-500" />
      <path d="M5 9.75c0-1.3 1.2-1.3 1.2 0" className="fill-navy-500" />
      <g fontSize={0.78} fontWeight={600} textAnchor="middle" className="fill-navy-500">
        <text x={3.7} y={5.8}>Their window</text><text x={15.9} y={5.8}>Your bedroom</text><text x={9.5} y={15.4}>Street</text>
      </g>
    </svg>
  );
}
