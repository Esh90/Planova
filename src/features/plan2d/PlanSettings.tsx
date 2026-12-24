"use client";

import { type Brief, type CarModel, MAX_FLOORS, MAX_ROOMS_ASKED } from "@/core/contracts";
import { programFor } from "@/core/layout/program";
import { Chip, classNames, Icon, Segmented } from "@/ui";
import { SHAPES, setShape, toggleWish, WISHES } from "./planWishes";

interface PlanSettingsProps {
  /** The brief with defaults filled in, so every setting shows a value. */
  brief: Brief;
  onChange: (next: Brief) => void;
  /** What the plot couldn't hold, from the plan just drawn. */
  shortfalls: string[];
}

const ROW = "flex items-center justify-between gap-4 py-3";
const LABEL = "text-sm font-medium text-navy-900";

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const button = "grid size-9 place-items-center rounded-full border border-navy-100 text-navy-700 transition-colors enabled:hover:border-navy-500 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-navy-500";
  return (
    <div className={ROW}>
      <span className={LABEL}>{label}</span>
      <span className="flex items-center gap-3">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={button}><Icon name="minus" className="size-4" /></button>
        <span aria-live="polite" className="w-5 text-center text-base font-semibold tabular-nums text-navy-900">{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={button}><Icon name="plus" className="size-4" /></button>
      </span>
    </div>
  );
}

const CARS: { id: string; label: string; cars: CarModel[] }[] = [
  { id: "0", label: "None", cars: ["none"] }, { id: "1", label: "One", cars: ["sedan"] }, { id: "2", label: "Two", cars: ["sedan", "sedan"] },
];

/**
 * Every count and choice behind the plan, changed in place. Each change redraws the plan at once,
 * so the family can see what more bedrooms, a second floor or a back garden does to their plot.
 */
export function PlanSettings({ brief, onChange, shortfalls }: PlanSettingsProps) {
  const program = programFor(brief);
  const set = (change: Partial<Brief>) => onChange({ ...brief, ...change });
  const carsId = String(brief.cars?.filter((car) => car !== "none").length ?? 1);
  return (
    <div>
      {shortfalls.length > 0 && (
        <div role="status" className="mb-4 rounded-xl border border-problem/30 bg-problem/5 px-4 py-3 text-sm text-navy-900">
          <p className="font-semibold">This plot can’t hold everything</p>
          <ul className="mt-1 list-disc pl-5 text-navy-500">{shortfalls.map((note) => <li key={note}>{note}</li>)}</ul>
          <p className="mt-1.5 text-navy-500">Try two floors, fewer rooms, or a larger plot.</p>
        </div>
      )}
      <div className="divide-y divide-navy-50">
        <Stepper label="Bedrooms" value={brief.bedrooms ?? 2} min={1} max={MAX_ROOMS_ASKED} onChange={(bedrooms) => set({ bedrooms })} />
        <Stepper label="Washrooms" value={brief.washrooms ?? 1} min={1} max={MAX_ROOMS_ASKED} onChange={(washrooms) => set({ washrooms })} />
        <div className={ROW}>
          <span className={LABEL}>Floors</span>
          <Segmented label="Floors" value={brief.floors ?? 1} onChange={(floors) => set({ floors })}
            options={Array.from({ length: MAX_FLOORS }, (_, i) => ({ id: i + 1, label: String(i + 1) }))} />
        </div>
        <div className={ROW}>
          <span className={LABEL}>Cars inside the gate</span>
          <Segmented label="Cars" value={carsId} onChange={(id) => set({ cars: CARS.find((c) => c.id === id)?.cars })} options={CARS} />
        </div>
        <div className={ROW}>
          <span className={LABEL}>Separate guest lounge</span>
          <Segmented label="Separate guest lounge" value={brief.separateGuestLounge === false ? "no" : "yes"}
            onChange={(id) => set({ separateGuestLounge: id === "yes" })} options={[{ id: "yes", label: "Yes" }, { id: "no", label: "No" }]} />
        </div>
        <div className={ROW}>
          <span className={LABEL}>Kitchen</span>
          <Segmented label="Kitchen" value={brief.kitchenStyle === "closed" ? "closed" : "open"}
            onChange={(id) => set({ kitchenStyle: id })} options={[{ id: "open", label: "Open" }, { id: "closed", label: "Closed" }]} />
        </div>
        <div className="py-3">
          <p className={LABEL}>Shape</p>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Shape">
            {SHAPES.map((shape) => (
              <Chip key={shape.id} selected={program.shape === shape.id} onClick={() => onChange(setShape(brief, shape.id))}>{shape.label}</Chip>
            ))}
          </div>
        </div>
        <div className="py-3">
          <p className={LABEL}>Also</p>
          <div className={classNames("mt-2 flex flex-wrap gap-1.5")} role="group" aria-label="Extras">
            {WISHES.map((wish) => {
              const on = wish.on(program);
              return <Chip key={wish.id} selected={on} onClick={() => onChange(toggleWish(brief, wish, !on))}>{wish.label}</Chip>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
