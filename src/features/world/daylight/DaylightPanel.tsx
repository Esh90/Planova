"use client";

import { Button, Chip, classNames } from "@/ui";
import { Icon } from "../ui/Icon";
import { CARD, CARD_NOTE } from "../ui/look";
import { type DayChoice, type DaylightSettings, FIRST_HOUR, LAST_HOUR, hourLabel } from "./daylight";

const DAYS: { id: DayChoice; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "winter", label: "21 Dec" },
  { id: "summer", label: "21 Jun" },
];

interface Props { settings: DaylightSettings; onChange: (next: DaylightSettings) => void; isNight: boolean }

/** Pick a day and drag through the hours to see real sun and shade on the plot, or play the whole day. */
export function DaylightPanel({ settings, onChange, isNight }: Props) {
  return (
    <div className={classNames(CARD, "w-72")}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <Icon name={isNight ? "moon" : "sun"} />
          <span className="leading-tight">
            <span className="block whitespace-nowrap text-sm font-semibold">{hourLabel(settings.hour)}</span>
            <span className={CARD_NOTE}>solar time</span>
          </span>
        </span>
        <Button size="small" variant="primary" className="whitespace-nowrap" aria-pressed={settings.playing} onClick={() => onChange({ ...settings, playing: !settings.playing })}>
          {settings.playing ? "Pause" : "Play the day"}
        </Button>
      </div>
      <input type="range" min={FIRST_HOUR} max={LAST_HOUR} step={0.25} value={settings.hour}
        aria-label="Time of day" className="mt-3 w-full accent-navy-500"
        onChange={(event) => onChange({ ...settings, hour: Number(event.target.value), playing: false })} />
      <div className="mt-2 flex gap-1.5" role="group" aria-label="Day of the year">
        {DAYS.map((d) => (
          <Chip key={d.id} selected={settings.day === d.id} onClick={() => onChange({ ...settings, day: d.id })}>{d.label}</Chip>
        ))}
      </div>
    </div>
  );
}
