"use client";

import { MAX_FLOORS, MAX_ROOMS_ASKED } from "@/core/contracts";

/** What the family tells us: plot size in feet, as plots are sold in Pakistan, and what they want. */
export interface PlotInput { widthFt: number; depthFt: number; bedrooms: number; floors: number; wishes: string }

const FIELD = "h-9 w-full rounded-lg border border-navy-100 bg-white px-2.5 text-sm text-navy-700 focus:outline-2 focus:outline-sand-500";
const LABEL = "flex flex-col gap-1 text-xs font-medium text-navy-500";

/** Plot size, bedrooms, floors and wishes in the family's own words; every change makes new layouts. */
export function PlotForm({ value, onChange }: { value: PlotInput; onChange: (next: PlotInput) => void }) {
  const set = <K extends keyof PlotInput>(key: K, v: PlotInput[K]) => onChange({ ...value, [key]: v });
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <label className={LABEL}>Width (ft)
        <input type="number" min={15} max={100} value={value.widthFt} className={FIELD} onChange={(e) => set("widthFt", Number(e.target.value))} />
      </label>
      <label className={LABEL}>Depth (ft)
        <input type="number" min={30} max={150} value={value.depthFt} className={FIELD} onChange={(e) => set("depthFt", Number(e.target.value))} />
      </label>
      <label className={LABEL}>Bedrooms
        <select value={value.bedrooms} className={FIELD} onChange={(e) => set("bedrooms", Number(e.target.value))}>
          {Array.from({ length: MAX_ROOMS_ASKED }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className={LABEL}>Floors
        <select value={value.floors} className={FIELD} onChange={(e) => set("floors", Number(e.target.value))}>
          <option value={0}>Whatever fits best</option>
          {Array.from({ length: MAX_FLOORS }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className={`${LABEL} col-span-2`}>In your own words
        <input type="text" value={value.wishes} placeholder="corner plot, prayer room, Spanish style" className={FIELD}
          onChange={(e) => set("wishes", e.target.value)} />
      </label>
    </div>
  );
}
