import type { Map as MapLibreMap } from "maplibre-gl";
import type { Plot } from "@/core/contracts";
import type { Camera } from "./openMap";

/** Sector F-8 in Islamabad, for people who choose their plot on the map themselves. */
export const START: Camera = { center: [73.0392, 33.7057], zoom: 15 };
/**
 * Arriving is quick: the map lands just above the plot and settles onto it in under a second, and
 * the boxes come as soon as it stops, while the last pictures finish drawing. Nobody waits.
 */
const PLOT_ZOOM = 18.8, ARRIVE_FROM_ZOOM = 17.6;
/** Room left around a framed place, in pixels, so its boundary isn't at the very edge. */
const FRAME_MARGIN = 40;
const FADE_MS = 450, LONGEST_WAIT_MS = 600, ARRIVE_MS = 900;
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
  // A map that was drawn before is already idle, and tells it only after drawing once more.
  map.triggerRepaint();
  return () => { done = true; clearTimeout(timer); map.off("idle", finish); };
}

export function lookAround(map: MapLibreMap): () => void {
  return whenDrawn(map, () => { show(map); map.easeTo(EXPLORE); });
}

/**
 * Goes to the plot, and tells when the camera rests there with its pictures drawn.
 * From far away the picture fades out and comes back above the area, then moves down to the plot.
 * With `bounds` (west, south, east, north), such as a whole sector, the camera frames all of it instead.
 */
export function arriveAt(map: MapLibreMap, { center }: Plot, far: boolean, onArrived: () => void, bounds?: [number, number, number, number]): () => void {
  const padding = covered();
  const framed = bounds && map.cameraForBounds([[bounds[0], bounds[1]], [bounds[2], bounds[3]]], { padding: { left: padding.left + FRAME_MARGIN, right: padding.right + FRAME_MARGIN, top: padding.top + FRAME_MARGIN, bottom: padding.bottom + FRAME_MARGIN } });
  const target = framed?.center && framed.zoom !== undefined
    // The framing already allows for the boxes, so the map's own padding is cleared for it.
    ? { center: framed.center, zoom: framed.zoom, padding: { left: 0, right: 0, top: 0, bottom: 0 } }
    : { center: [center.lng, center.lat] as [number, number], zoom: PLOT_ZOOM, padding };
  let stop: () => void = NOTHING;
  const settle = () => { stop = whenDrawn(map, onArrived); };
  const goDown = (duration: number) => {
    show(map);
    map.easeTo({ ...target, duration, easing: easeInOut });
    map.once("moveend", settle);
  };
  if (wantsStillness()) { map.jumpTo(target); show(map); settle(); }
  else if (!far) goDown(ARRIVE_MS / 2);
  else {
    map.jumpTo({ ...target, zoom: Math.min(target.zoom - 1, ARRIVE_FROM_ZOOM) });
    goDown(ARRIVE_MS);
  }
  return () => { map.off("moveend", settle); stop(); };
}
