"use client";

import type { SunlightMap } from "@/core/geometry";
import { SUN_RAMP } from "../materials/palette";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The ramp as a CSS gradient, built from the same numbers as the 3D patches. */
const GRADIENT = `linear-gradient(to right, ${SUN_RAMP.map(([r, g, b]) => `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`).join(", ")})`;

interface Props {
  map: SunlightMap; labels: Record<string, string>; date: [number, number, number]; floors: number; floor: number; onFloor: (floor: number) => void;
}

/** What the colours mean, which day they are for, the sunniest room, and which floor is shown. */
export function SunLegend({ map, labels, date, floors, floor, onFloor }: Props) {
  const [best] = Object.entries(map.rooms).sort((a, b) => b[1] - a[1]);
  return (
    <div className="w-56 rounded-xl bg-navy-900/85 p-2.5 text-sand-50 shadow-lg backdrop-blur">
      <p className="text-xs font-semibold">Direct sun on the floor, {date[2]} {MONTHS[date[1]]}</p>
      <div className="mt-1.5 h-2.5 rounded-full" style={{ background: GRADIENT }} aria-hidden />
      <div className="mt-0.5 flex justify-between text-[10px] text-sand-200"><span>None</span><span>{map.daylightHours.toFixed(1)} h, all day</span></div>
      {best && best[1] > 0 && (
        <p className="mt-1.5 text-[11px] text-sand-100">Sunniest: <span className="font-semibold">{labels[best[0]]}</span>, {best[1].toFixed(1)} h on average.</p>
      )}
      <p className="mt-1 text-[10px] text-sand-200">Pick another day in the sun panel to compare seasons.</p>
      {floors > 1 && (
        <div className="mt-2 flex gap-1" role="group" aria-label="Floor">
          {Array.from({ length: floors }, (_, f) => (
            <button key={f} type="button" aria-pressed={floor === f} onClick={() => onFloor(f)}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${floor === f ? "bg-sand-200 text-navy-900" : "bg-navy-700 text-sand-100"}`}>
              {f === 0 ? "Ground floor" : "Upstairs"}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
