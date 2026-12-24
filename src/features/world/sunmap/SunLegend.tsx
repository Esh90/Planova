"use client";

import type { SunlightMap } from "@/core/geometry";
import { Chip, classNames } from "@/ui";
import { CARD, CARD_NOTE, CARD_TITLE } from "../ui/look";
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
    <div className={classNames(CARD, "w-64")}>
      <p className={CARD_TITLE}>Direct sun on the floor, {date[2]} {MONTHS[date[1]]}</p>
      <div className="mt-1.5 h-2.5 rounded-full" style={{ background: GRADIENT }} aria-hidden />
      <div className="mt-1 flex justify-between text-[11px] text-navy-400"><span>None</span><span>{map.daylightHours.toFixed(1)} h, all day</span></div>
      {best && best[1] > 0 && (
        <p className="mt-2 text-xs text-navy-500">Sunniest: <span className="font-semibold">{labels[best[0]]}</span>, {best[1].toFixed(1)} h on average.</p>
      )}
      <p className={classNames(CARD_NOTE, "mt-1")}>Pick another day under the time of day to compare seasons.</p>
      {floors > 1 && (
        <div className="mt-3 flex gap-1.5" role="group" aria-label="Floor">
          {Array.from({ length: floors }, (_, f) => (
            <Chip key={f} selected={floor === f} onClick={() => onFloor(f)}>{f === 0 ? "Ground floor" : "Upstairs"}</Chip>
          ))}
        </div>
      )}
    </div>
  );
}
