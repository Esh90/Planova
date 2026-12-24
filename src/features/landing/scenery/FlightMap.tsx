"use client";

import { type GeoJSONSource, type Map as MapLibreMap, Marker } from "maplibre-gl";
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { DEMO_PLOT } from "@/features/map/demoPlot";
import { type LngLat, planToLngLat, plotCorners } from "@/features/map/geo";
import { token } from "@/features/map/plotLayers";
import { cameraAt, clamp, partOfLine, presence, type Stop } from "./path";
import { createScenery, CREDIT_LOOK, keepSteady } from "./createScenery";

const PLOT: LngLat = [DEMO_PLOT.center.lng, DEMO_PLOT.center.lat];
const CORNERS = plotCorners(DEMO_PLOT).map((corner) => planToLngLat(DEMO_PLOT, corner));
const OUTLINE = [...CORNERS, CORNERS[0]];

/** From the foot of the Margalla Hills down to one plot in Islamabad. */
const STOPS: Stop[] = [
  { at: 0.04, center: [73.0395, 33.7225], zoom: 13.5, pitch: 74, bearing: -14 },
  { at: 0.48, center: [73.0385, 33.7105], zoom: 16, pitch: 62, bearing: 22 },
  { at: 0.9, center: PLOT, zoom: 19.1, pitch: 38, bearing: DEMO_PLOT.bearingDeg },
];
const LANDMARKS: { name: string; at: LngLat }[] = [
  { name: "Faisal Mosque", at: [73.0372, 33.7298] },
  { name: "Margalla Hills", at: [73.0435, 33.7585] },
];

const LANDMARKS_UNTIL = 0.2;
const OUTLINE_FROM = 0.74, OUTLINE_UNTIL = 0.92;
/** The camera glides after the scroll position instead of copying every wheel click. */
const GLIDE_MS = 220;
const OPENING_MS = 4200, OPENING_ZOOM_OUT = 1.3, OPENING_TURN = 26;
const DRIFT_DEGREES = 5, DRIFT_MS = 9000;
const SMALL_SCREEN = 768, SMALL_SCREEN_ZOOM_OUT = 0.5;
const SHADE = "bg-linear-to-t from-navy-900/85 via-navy-900/0 via-55% to-navy-900/35";

function addPlot(map: MapLibreMap) {
  map.addSource("plot", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } } });
  map.addLayer({ id: "plot", type: "line", source: "plot", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": token("sand-400"), "line-width": 4 } });
}

function addLandmarks(map: MapLibreMap): HTMLElement[] {
  return LANDMARKS.map(({ name, at }) => {
    const element = document.createElement("div");
    const label = document.createElement("div");
    label.className = "flex flex-col items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-white after:h-9 after:w-px after:bg-white/70";
    label.textContent = name;
    element.append(label);
    new Marker({ element, anchor: "bottom" }).setLngLat(at).addTo(map);
    return label;
  });
}

interface FlightMapProps { section: RefObject<HTMLElement | null>; onProgress: (progress: number) => void; onReady: () => void }

export function FlightMap({ section, onProgress, onReady }: FlightMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const report = useEffectEvent(onProgress);
  const ready = useEffectEvent(onReady);

  useEffect(() => {
    if (!container.current || !section.current) return;
    const target = section.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, visible = true, stop = () => {};

    const start = (map: MapLibreMap) => {
      addPlot(map);
      const landmarks = addLandmarks(map);
      const wanted = () => { const { top, height } = target.getBoundingClientRect(); return clamp(-top / (height - innerHeight)); };
      const began = performance.now();
      let progress = wanted(), before = began, drawn = -1;

      const draw = (now: number) => {
        const goal = wanted();
        progress = still ? goal : goal + (progress - goal) * Math.exp(-(now - before) / GLIDE_MS);
        before = now;
        report(progress);
        const opening = still ? 0 : (1 - clamp((now - began) / OPENING_MS)) ** 3;
        const drift = still ? 0 : Math.sin((now - began) / DRIFT_MS) * DRIFT_DEGREES * presence(progress, -1, 0.05, 0.4);
        const camera = cameraAt(STOPS, progress);
        const zoom = camera.zoom - opening * OPENING_ZOOM_OUT - (map.getContainer().clientWidth < SMALL_SCREEN ? SMALL_SCREEN_ZOOM_OUT : 0);
        keepSteady(map, zoom);
        map.jumpTo({ ...camera, zoom, bearing: camera.bearing + drift - opening * OPENING_TURN });
        landmarks.forEach((label) => { label.style.opacity = String(presence(progress, -1, LANDMARKS_UNTIL) * (1 - opening)); });
        const outline = clamp((progress - OUTLINE_FROM) / (OUTLINE_UNTIL - OUTLINE_FROM));
        if (outline !== drawn) {
          drawn = outline;
          map.getSource<GeoJSONSource>("plot")?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: outline ? partOfLine(OUTLINE, outline) : [] } });
        }
        frame = visible ? requestAnimationFrame(draw) : 0;
      };
      const observer = new IntersectionObserver(([{ isIntersecting }]) => {
        visible = isIntersecting;
        if (visible && !frame) { before = performance.now(); progress = wanted(); frame = requestAnimationFrame(draw); }
      });
      observer.observe(target);
      stop = () => observer.disconnect();
      map.once("idle", ready);
      map.once("render", ready);
    };

    const remove = createScenery({ container: container.current, camera: cameraAt(STOPS, 0), shade: SHADE, onReady: start });
    return () => { visible = false; cancelAnimationFrame(frame); stop(); remove(); };
  }, [section]);

  return <div ref={container} aria-hidden="true" className={`h-full w-full ${CREDIT_LOOK}`} />;
}
