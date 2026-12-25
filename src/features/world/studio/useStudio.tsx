"use client";

import { type ReactNode, useCallback, useMemo, useState } from "react";
import type { House, WorldProps } from "@/core/contracts";
import { type SunlightMap, sunlightMap } from "@/core/geometry";
import { STYLE_FINISHES } from "@/core/layout/constants";
import { BuildBanner } from "../build/BuildBanner";
import type { BuildStage } from "../build/buildStages";
import type { StudioTool } from "./StudioBar";
import { SunLegend } from "../sunmap/SunLegend";
import { useCapture } from "./useCapture";
import { classNames } from "@/ui";
import { CARD, CARD_NOTE } from "../ui/look";
import { StylePicker } from "./StylePicker";
import { DaylightPanel } from "../daylight/DaylightPanel";
import { type DaylightSettings, hourLabel } from "../daylight/daylight";

import { useBeforeAfter } from "./useBeforeAfter";

type Build = { stage: BuildStage | null; step: number; steps: number };

/** What the studio tools change in the world, and the bar, panel and banner that control them. */
export interface Studio {
  /** The house to draw: the plan, or its earlier version, in its own style or one being tried on. */
  house: House;
  /** False while showing the house before a fix, whose test result no longer applies. */
  showTest: boolean;
  build: { onStage: (stage: BuildStage | null, step: number, steps: number) => void; furnished: boolean } | null;
  measuring: boolean;
  /** The family is shown going about their day. */
  family: boolean;
  /** Hours of sun on the floors of one storey, for the chosen day. */
  sun: { map: SunlightMap; floor: number } | null;
  tools: StudioTool[];
  panel: ReactNode;
  banner: ReactNode;
  /** Each photo asked for, and where the finished photo goes. */
  photo: { request: number; onPhoto: (blob: Blob) => void };
  /** While a tour video records, the camera flies round; this ends it. */
  onTourDone: (() => void) | null;
}

/**
 * The studio tools: watch the house being built, try other styles on it, compare it with how it was
 * before a fix, and measure it. None of them changes the plan.
 */
interface Options {
  onFamilyStart: () => void; date: [number, number, number]; getCanvas: () => HTMLCanvasElement | null;
  daylight: { settings: DaylightSettings; setSettings: (next: DaylightSettings) => void; isNight: boolean };
}

export function useStudio(props: WorldProps, ready: boolean, { onFamilyStart, date, getCanvas, daylight }: Options): Studio {
  const { house, mode, neighbours } = props;
  const [building, setBuilding] = useState<Build | null>(null);
  const [preview, setPreview] = useState<{ house: House; style: string } | null>(null);
  // One side panel at a time: trying styles, or the time of day.
  const [openPanel, setOpenPanel] = useState<"styles" | "time" | null>(null);
  const stylesOpen = openPanel === "styles";
  const timeOpen = openPanel === "time";
  const togglePanel = (panel: "styles" | "time") => setOpenPanel(openPanel === panel ? null : panel);
  const [measure, setMeasure] = useState(false);
  const [family, setFamily] = useState(false);
  const [sunOn, setSunOn] = useState(false);
  const [sunFloor, setSunFloor] = useState(0);
  const capture = useCapture(getCanvas);
  const { recording } = capture;
  const compare = useBeforeAfter(house);
  // A style being tried on belongs to the plan it was tried on; a new plan shows its own style.
  const previewStyle = preview && preview.house === house ? preview.style : null;

  const onStage = useCallback((stage: BuildStage | null, step: number, steps: number) => {
    setBuilding(stage ? { stage, step, steps } : null);
  }, []);
  const build = useMemo(() => (building ? { onStage, furnished: Boolean(building.stage?.furnished) } : null), [building, onStage]);
  const base = compare.showingBefore && compare.before ? compare.before : house;
  const shown = useMemo(() => {
    const finishes = previewStyle ? STYLE_FINISHES[previewStyle] : undefined;
    return finishes ? { ...base, finishes } : base;
  }, [base, previewStyle]);

  const orbit = mode === "orbit" && ready;
  const showSun = orbit && sunOn;
  const floors = Math.max(...shown.rooms.map((room) => room.floor)) + 1;
  const floor = Math.min(sunFloor, floors - 1);
  // Tracing the sun takes a moment, so it runs only while the map is shown, and again only when the plan or day changes.
  const map = useMemo(() => (showSun ? sunlightMap(shown, neighbours, date) : null), [showSun, shown, neighbours, date]);
  const tools: StudioTool[] = [];
  if (orbit) {
    tools.push({ id: "build", label: building ? "Stop building" : "Watch it built", icon: "build", active: Boolean(building),
      onClick: () => setBuilding(building ? null : { stage: null, step: 0, steps: 0 }) });
  }
  if (orbit) {
    tools.push({ id: "family", label: "A day at home", icon: "family", active: family, onClick: () => {
      if (!family) onFamilyStart();
      setFamily(!family);
    } });
  }
  if (ready) tools.push({ id: "styles", label: "Try styles", icon: "styles", active: stylesOpen, onClick: () => togglePanel("styles") });
  if (ready) {
    tools.push({ id: "time", label: hourLabel(daylight.settings.hour), icon: daylight.isNight ? "moon" : "sun", active: timeOpen, onClick: () => togglePanel("time") });
  }
  if (ready && compare.before) {
    tools.push({ id: "compare", label: compare.showingBefore ? "Show after" : "Show before", icon: "compare", active: compare.showingBefore,
      onClick: () => compare.setShowingBefore(!compare.showingBefore) });
  }
  if (ready) {
    tools.push({ id: "video", label: recording ? "Stop recording" : orbit ? "Tour video" : "Record", icon: recording ? "stop" : "video", active: recording !== null,
      onClick: () => (recording ? capture.stop() : capture.start(orbit ? "tour" : "live")) });
    tools.push({ id: "photo", label: "Photo", icon: "photo", active: false, onClick: capture.takePhoto });
  }
  if (orbit) tools.push({ id: "sun", label: "Sun map", icon: "heat", active: sunOn, onClick: () => setSunOn(!sunOn) });
  if (orbit) tools.push({ id: "measure", label: "Measure", icon: "measure", active: measure, onClick: () => setMeasure(!measure) });

  const labels = Object.fromEntries(shown.rooms.map((room) => [room.id, room.label]));
  const panel = ready && stylesOpen
    ? <StylePicker current={house.finishes.style} preview={previewStyle} onPreview={(style) => setPreview(style ? { house, style } : null)} />
    : ready && timeOpen ? <DaylightPanel settings={daylight.settings} onChange={daylight.setSettings} isNight={daylight.isNight} />
    : map ? <SunLegend map={map} labels={labels} date={date} floors={floors} floor={floor} onFloor={setSunFloor} /> : null;
  const banner = recording ? <StatusBanner text="● Recording" detail={recording === "tour" ? "The camera flies once round the house." : "Press “Stop recording” when you are done."} />
    : capture.failed ? <StatusBanner text="This browser cannot record video" detail="Try a recent Chrome, Edge or Firefox." />
    : building?.stage ? <BuildBanner stage={building.stage} step={building.step} steps={building.steps} />
    : compare.showingBefore ? <StatusBanner text="Before the fix" detail="Press “Show after” to see the change." />
      : orbit && measure ? <StatusBanner text="Measure" detail="Click two points on the house or ground." />
        : null;
  return { house: shown, showTest: !compare.showingBefore, build: orbit ? build : null, measuring: orbit && measure, family: orbit && family, sun: map ? { map, floor } : null, tools, panel, banner,
    photo: { request: capture.photoRequest, onPhoto: capture.onPhoto },
    onTourDone: recording === "tour" && orbit ? capture.stop : null,
  };
}

function StatusBanner({ text, detail }: { text: string; detail: string }) {
  return (
    <div role="status" aria-live="polite" className={classNames(CARD, "pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 px-5 py-2.5 text-center lg:top-6")}>
      <p className="text-sm font-semibold">{text}</p>
      <p className={CARD_NOTE}>{detail}</p>
    </div>
  );
}
