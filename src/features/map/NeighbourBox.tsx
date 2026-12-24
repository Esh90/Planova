import type { Neighbour } from "@/core/contracts";
import { classNames } from "@/ui";
import { ARRIVE, BOX, CHOICE, CHOICE_OFF, FOCUS } from "./glass";

interface NeighbourBoxProps {
  /** Null while the houses are being found, or when there are none. */
  neighbour: Neighbour | null;
  message: string | null;
  onFloors: (floors: number) => void;
  onRemove: () => void;
  className?: string;
}

const FLOOR_COUNTS = [1, 2, 3, 4, 5];
const SOURCES: Record<Neighbour["floorsSource"], string> = { user: "Set by you", osm: "From OpenStreetMap", estimated: "Our estimate" };

/** The floors of the chosen house next door. They decide the shade on the plot. */
export function NeighbourBox({ neighbour, message, onFloors, onRemove, className }: NeighbourBoxProps) {
  return (
    <section aria-label="House next door" className={classNames(BOX, ARRIVE, "p-4 pt-3.5 delay-300", className)}>
      <h2 className="flex items-baseline justify-between gap-3 text-[15px] font-medium">How tall is next door?{neighbour && <span className="text-[13px] font-normal text-navy-400">{SOURCES[neighbour.floorsSource]}</span>}</h2>
      <p className="mt-1 text-[12.5px] leading-snug text-navy-500">Its floors decide how much sun your plot gets and whether its windows can see into yours. Tap a house on the map, then set its floors.</p>
      {neighbour && (
        <div role="group" aria-label="Number of floors" className="mt-2.5 grid grid-cols-5 gap-1.25">
          {FLOOR_COUNTS.map((count) => (
            <button key={count} type="button" aria-pressed={count === neighbour.floors} onClick={() => onFloors(count)}
              className={classNames(CHOICE, count === neighbour.floors ? "border-transparent bg-navy-800 text-white" : CHOICE_OFF)}>{count}</button>
          ))}
        </div>
      )}
      <p aria-live="polite" className="mt-2 text-[12.5px] leading-snug text-navy-400">
        {message ?? null}
        {neighbour && <> <button type="button" onClick={onRemove} className={classNames("rounded-sm underline underline-offset-2 hover:text-navy-900", FOCUS)}>Not there? Remove it</button></>}
      </p>
    </section>
  );
}
