import type { Plot } from "@/core/contracts";
import { classNames, Icon } from "@/ui";
import { normaliseBearing } from "./geo";
import { ARRIVE, BOX, CHOICE, CHOICE_OFF, FOCUS } from "./glass";
import { windName } from "./roads";

interface TurnBoxProps { plot: Plot; road: string | null; onTurn: (bearingDeg: number) => void; className?: string }

const QUARTER_TURN = 90, HALF_TURN = 180;
const TICKS = Array.from({ length: 24 }, (_, index) => index * 15);

function Dial({ bearing }: { bearing: number }) {
  return (
    <svg viewBox="0 0 62 62" aria-hidden="true" className="size-14 shrink-0 stroke-navy-400">
      <circle cx="31" cy="31" r="29" className="fill-white/40 stroke-white" />
      {TICKS.map((angle) => <path key={angle} d={angle % QUARTER_TURN ? "M31 5v3" : "M31 4v6"} transform={`rotate(${angle} 31 31)`} opacity={angle % QUARTER_TURN ? 0.45 : 1} />)}
      <g transform={`rotate(${bearing} 31 31)`} className="stroke-navy-800">
        <rect x="25.5" y="21" width="11" height="20" rx="1.5" strokeWidth="1.3" className="fill-sand-500" /><path d="M25 41h12" strokeWidth="3.4" />
      </g>
    </svg>
  );
}

/** Turns the plot until its front lies along the road. */
export function TurnBox({ plot: { bearingDeg }, road, onTurn, className }: TurnBoxProps) {
  const turn = (degrees: number) => onTurn(normaliseBearing(bearingDeg + degrees));
  return (
    <section aria-label="Direction of the plot" className={classNames(BOX, ARRIVE, "p-4 pt-3.5 delay-200", className)}>
      <div className="flex items-center gap-3.5">
        <Dial bearing={bearingDeg} />
        <div>
          <h2 className="text-[15px] font-medium">Facing {windName(bearingDeg + HALF_TURN)}</h2>
          <p className="text-[13px] leading-snug text-navy-400">The thick edge should lie along {road ? `your road, ${road}` : "your road"}.</p>
        </div>
      </div>
      <input type="range" min={0} max={359} value={bearingDeg} aria-label="Turn the plot" aria-valuetext={`${bearingDeg} degrees`} onChange={(event) => onTurn(Number(event.target.value))}
        className={classNames("mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-navy-900/15 accent-navy-800", FOCUS,
          "[&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-navy-800")} />
      <div className="mt-2.5 grid grid-cols-2 gap-1.25">
        <button type="button" onClick={() => turn(-QUARTER_TURN)} className={classNames(CHOICE, CHOICE_OFF, "flex items-center justify-center gap-1.5")}><Icon name="turnLeft" className="size-4" />Turn left</button>
        <button type="button" onClick={() => turn(QUARTER_TURN)} className={classNames(CHOICE, CHOICE_OFF, "flex items-center justify-center gap-1.5")}>Turn right<Icon name="turnRight" className="size-4" /></button>
      </div>
    </section>
  );
}
