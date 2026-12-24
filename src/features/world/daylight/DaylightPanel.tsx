"use client";

import { Icon } from "../ui/Icon";
import { type DayChoice, type DaylightSettings, FIRST_HOUR, LAST_HOUR, hourLabel } from "./daylight";

const DAYS: { id: DayChoice; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "winter", label: "21 Dec" },
  { id: "summer", label: "21 Jun" },
];

interface Props { settings: DaylightSettings; onChange: (next: DaylightSettings) => void; isNight: boolean }

/** Pick a day and drag through the hours to see real sun and shade on the plot, or play the whole day. */
export function DaylightPanel({ settings, onChange, isNight }: Props) {
  const chip = "rounded-full px-2.5 py-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-sand-300";
  return (
    <div className="w-64 rounded-xl bg-navy-900/85 p-3 text-sand-50 shadow-lg backdrop-blur">
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          <Icon name={isNight ? "moon" : "sun"} />{hourLabel(settings.hour)}
          <span className="ml-1 text-xs font-normal text-sand-200">solar time</span>
        </span>
        <button type="button" onClick={() => onChange({ ...settings, playing: !settings.playing })}
          aria-pressed={settings.playing} className={`${chip} bg-sand-500 text-navy-900`}>
          {settings.playing ? "Pause" : "Play the day"}
        </button>
      </div>
      <input type="range" min={FIRST_HOUR} max={LAST_HOUR} step={0.25} value={settings.hour}
        aria-label="Time of day" className="w-full accent-sand-500"
        onChange={(event) => onChange({ ...settings, hour: Number(event.target.value), playing: false })} />
      <div className="mt-2 flex gap-1.5" role="group" aria-label="Day of the year">
        {DAYS.map((d) => (
          <button key={d.id} type="button" aria-pressed={settings.day === d.id} onClick={() => onChange({ ...settings, day: d.id })}
            className={`${chip} ${settings.day === d.id ? "bg-sand-200 text-navy-900" : "bg-navy-700 text-sand-100"}`}>
            {d.label}
          </button>
        ))}
      </div>
    </div>
  );
}
