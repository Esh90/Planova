import type { Map as MapLibreMap } from "maplibre-gl";
import type { Camera } from "./scenery";

export const CITIES: { name: string; camera: Camera }[] = [
  { name: "Islamabad", camera: { center: [73.0372, 33.7298], zoom: 14.8, pitch: 70, bearing: 10 } },
  { name: "Lahore", camera: { center: [74.3107, 31.5881], zoom: 15.4, pitch: 64, bearing: 60 } },
  { name: "Karachi", camera: { center: [67.03, 24.822], zoom: 14.9, pitch: 48, bearing: 215 } },
  { name: "Quetta", camera: { center: [67.005, 30.2], zoom: 13.2, pitch: 74, bearing: 60 } },
  { name: "Peshawar", camera: { center: [71.4275, 33.984], zoom: 14, pitch: 72, bearing: 285 } },
];

const FADE_MS = 500, LONGEST_WAIT_MS = 3500;
const ARRIVE_MS = 4500, ARRIVE_ZOOM = 0.8, ARRIVE_TURN = 18;
const DRIFT_MS = 60_000, DRIFT_DEGREES = 40;

/** Cuts to a city, moves in, then circles slowly. Returns a function that ends the visit. */
export function visitCity(map: MapLibreMap, view: HTMLElement, camera: Camera): () => void {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    view.style.opacity = "1";
    if (!still) map.easeTo({ ...camera, duration: ARRIVE_MS, easing: (share) => 1 - (1 - share) ** 3 });
  };
  const circle = () => {
    if (shown && !still && !map.isMoving()) map.easeTo({ bearing: map.getBearing() + DRIFT_DEGREES, duration: DRIFT_MS, easing: (share) => share });
  };
  view.style.opacity = "0";
  // Each city is loaded while the screen is dark, so nobody sees a half-drawn map.
  const timers = [setTimeout(() => {
    map.jumpTo(still ? camera : { ...camera, zoom: camera.zoom - ARRIVE_ZOOM, bearing: camera.bearing - ARRIVE_TURN });
    map.once("idle", show);
    timers.push(setTimeout(show, LONGEST_WAIT_MS));
  }, FADE_MS)];
  map.on("moveend", circle);
  return () => {
    timers.forEach(clearTimeout);
    map.off("idle", show);
    map.off("moveend", circle);
    map.stop();
    view.style.opacity = "1";
  };
}
