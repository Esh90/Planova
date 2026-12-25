import Image from "next/image";
import { classNames } from "@/ui";
import houseLines from "./pictures/house-lines.webp";
import houseParking from "./pictures/house-parking.webp";

export type CheckId = "parking" | "guests" | "neighbours";

interface Note { text: string; x: number; y: number; line: string }

/**
 * The parking drawing shows the car parked nose first, as the test measures it, so it sticks out of the porch.
 * What each check looks at in the drawing. Points are in the drawing's own pixels (1440 × 640).
 * The sizes are those of the sample house and of the sedan in our car test.
 */
const MARKS: Record<CheckId, { route?: string; shape?: string; notes: Note[] }> = {
  guests: {
    route: "M657 361L698 307L670 262L612 224L590 235L553 263L589 289",
    notes: [
      { text: "Washroom", x: 392, y: 474, line: "M589 289L424 474H392" },
      { text: "Guest lounge", x: 562, y: 560, line: "M657 361L594 560H562" },
    ],
  },
  parking: {
    shape: "M1015 461L1075 421L896 310L836 345Z",
    notes: [
      { text: "Porch 12′10″ (3.9 m)", x: 640, y: 548, line: "M760 430L690 548H640" },
      { text: "Car 15′5″ (4.7 m)", x: 930, y: 588, line: "M1030 452L970 588H930" },
    ],
  },
  neighbours: {
    shape: "M1092 596L684 383L754 341Z",
    notes: [
      { text: "Your front window", x: 612, y: 540, line: "M700 376L640 540H612" },
      { text: "House across the street", x: 1020, y: 574, line: "M1092 596L1060 574H1020" },
    ],
  },
};
const WIDE = 1440, HIGH = 640;

/** The sample house without its roof, with one check drawn on top. */
export function HouseDrawing({ check, withNotes = false, className }: { check: CheckId; withNotes?: boolean; className?: string }) {
  const { route, shape, notes } = MARKS[check];
  return (
    <div className={classNames("relative aspect-[9/4]", className)}>
      <Image src={check === "parking" ? houseParking : houseLines} alt="Line drawing of a small house between its neighbours, seen from above without its roof" fill sizes="(max-width: 640px) 200vw, 100vw" />
      <svg key={check} viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true" className="absolute inset-0 size-full fill-none stroke-sand-700 transition-opacity duration-500 starting:opacity-0">
        {shape && <path d={shape} className="fill-sand-500/60" strokeWidth={2} strokeLinejoin="round" />}
        {route && <path d={route} className="lp-march" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 12" />}
        {route && <circle cx={589} cy={289} r={9} className="fill-sand-700 stroke-none" />}
        {withNotes && notes.map(({ text, line }) => <path key={text} d={line} className="stroke-navy-700" strokeWidth={1.2} />)}
      </svg>
      {withNotes && notes.map(({ text, x, y }) => (
        <span key={text} style={{ left: `${(x / WIDE) * 100}%`, top: `${(y / HIGH) * 100}%` }}
          className="absolute -translate-x-full -translate-y-1/2 whitespace-nowrap rounded-full bg-navy-700 px-2.5 py-1 text-[11px] text-white sm:px-3.5 sm:py-1.5 sm:text-[15px]">{text}</span>
      ))}
    </div>
  );
}
