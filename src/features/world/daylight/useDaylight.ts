import { useEffect, useMemo, useState } from "react";
import type { Plot } from "@/core/contracts";
import { DEFAULT_SETTINGS, type DaylightSettings, FIRST_HOUR, LAST_HOUR, type LightState, dateFor, lightFor } from "./daylight";

/** Playing the day moves this many solar hours every tick: the whole day in about forty seconds. */
const PLAY_STEP = 0.05;
const PLAY_TICK_MS = 110;

/** The chosen day and hour, the light they give, and a clock that plays the day when asked. */
export function useDaylight(plot: Plot): {
  settings: DaylightSettings; setSettings: (s: DaylightSettings) => void; light: LightState; date: [number, number, number];
} {
  const [settings, setSettings] = useState<DaylightSettings>(DEFAULT_SETTINGS);
  const [today] = useState(() => new Date());

  useEffect(() => {
    if (!settings.playing) return;
    const timer = setInterval(() => {
      setSettings((s) => ({ ...s, hour: s.hour + PLAY_STEP > LAST_HOUR ? FIRST_HOUR : s.hour + PLAY_STEP }));
    }, PLAY_TICK_MS);
    return () => clearInterval(timer);
  }, [settings.playing]);

  const light = useMemo(() => lightFor(plot, settings, today), [plot, settings, today]);
  const date = useMemo(() => dateFor(settings.day, today), [settings.day, today]);
  return { settings, setSettings, light, date };
}
