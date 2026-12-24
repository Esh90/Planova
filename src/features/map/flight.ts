import type { Map as MapLibreMap } from "maplibre-gl";
import type { Plot } from "@/core/contracts";
import type { Camera } from "./openMap";

/** Faisal Mosque in Islamabad, the first picture of the studio. */
export const OPENING: Camera = { center: [73.0373, 33.7297], zoom: 17.7 };
const SMALL_OPENING_ZOOM = 17.3;
const DRIFT_MS = 45_000, DRIFT_ZOOM = 0.35;

const PLOT_ZOOM = 18.8, ARRIVE_FROM_ZOOM = 14.6;
const FADE_MS = 450, LONGEST_WAIT_MS = 2500, ARRIVE_MS = 3000;
const EXPLORE = { zoom: 15.5, duration: 1500 };
/** Below this width the boxes lie under the map instead of beside it. */
const WIDE_SCREEN = 1024;

const isWide = () => innerWidth >= WIDE_SCREEN;
const wantsStillness = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeInOut = (share: number) => (share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2);

/** The part of the map that the boxes cover, so the plot is centred in what is left. */
const covered = () => (isWide() ? { left: 330, right: 0, top: 20, bottom: 40 } : { left: 0, right: 0, top: 110, bottom: 380 });

const NOTHING = () => undefined;

/** Hides the map until its pictures are there, so nobody sees a half-drawn map. */
export function hide(map: MapLibreMap): void {
  const view = map.getCanvasContainer();
  view.style.transition = `opacity ${FADE_MS}ms ease`;
  view.style.opacity = "0";
}

const show = (map: MapLibreMap) => { map.getCanvasContainer().style.opacity = "1"; };

/** Waits for the pictures in view, but not forever. Returns a function that stops waiting. */
function whenDrawn(map: MapLibreMap, then: () => void): () => void {
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    then();
  };
  const timer = setTimeout(finish, LONGEST_WAIT_MS);
  map.once("idle", finish);
  return () => { done = true; clearTimeout(timer); map.off("idle", finish); };
}

/** Rests on the opening view with the mosque beside the question, and moves in very slowly. */
export function showOpening(map: MapLibreMap, onShown: () => void): () => void {
  const { clientWidth, clientHeight } = map.getContainer();
  const zoom = isWide() ? OPENING.zoom : SMALL_OPENING_ZOOM;
  const padding = isWide() ? { left: clientWidth * 0.42, right: 0, top: 0, bottom: 0 } : { left: 0, right: 0, top: clientHeight * 0.42, bottom: 0 };
  map.jumpTo({ ...OPENING, zoom, padding });
  return whenDrawn(map, () => {
    show(map);
    onShown();
    if (!wantsStillness()) map.easeTo({ zoom: zoom + DRIFT_ZOOM, duration: DRIFT_MS, easing: (share) => share });
  });
}

export function lookAround(map: MapLibreMap): void {
  show(map);
  map.easeTo({ ...EXPLORE, padding: { left: 0, right: 0, top: 0, bottom: 0 } });
}

/**
 * Goes to the plot, and tells when the camera rests there with its pictures drawn.
 * From far away the picture fades out and comes back above the area, then moves down to the plot.
 */
export function arriveAt(map: MapLibreMap, { center }: Plot, far: boolean, onArrived: () => void): () => void {
  const target = { center: [center.lng, center.lat] as [number, number], zoom: PLOT_ZOOM, padding: covered() };
  let stop: () => void = NOTHING;
  const settle = () => { stop = whenDrawn(map, onArrived); };
  const goDown = (duration: number) => {
    show(map);
    map.easeTo({ ...target, duration, easing: easeInOut });
    map.once("moveend", settle);
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (wantsStillness()) { map.jumpTo(target); show(map); settle(); }
  else if (!far) goDown(ARRIVE_MS / 2);
  else {
    hide(map);
    timer = setTimeout(() => {
      map.jumpTo({ ...target, zoom: ARRIVE_FROM_ZOOM });
      stop = whenDrawn(map, () => goDown(ARRIVE_MS));
    }, FADE_MS);
  }
  return () => { clearTimeout(timer); map.off("moveend", settle); stop(); };
}
