"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { createScenery, CREDIT_LOOK } from "./createScenery";
import type { Camera } from "./path";

const FADE_MS = 600, LONGEST_WAIT_MS = 3500;
const ARRIVE_MS = 4500, ARRIVE_ZOOM = 0.8, ARRIVE_TURN = 18;
const DRIFT_MS = 60_000, DRIFT_DEGREES = 40;
const SHADE = "bg-linear-to-t from-navy-900/80 via-navy-900/5 via-55% to-navy-900/35";

/** Cuts to one real city after another, moves in, then circles slowly. */
export function CityMap({ camera }: { camera: Camera }) {
  const container = useRef<HTMLDivElement>(null);
  const first = useRef(camera);
  const [map, setMap] = useState<MapLibreMap | null>(null);

  useEffect(() => {
    if (!container.current) return;
    const remove = createScenery({ container: container.current, camera: first.current, shade: SHADE, onReady: setMap });
    return () => { setMap(null); remove(); };
  }, []);

  useEffect(() => {
    const view = container.current;
    if (!map || !view) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = false;
    const circle = () => map.easeTo({ bearing: camera.bearing + DRIFT_DEGREES, duration: DRIFT_MS, easing: (share) => share });
    const show = () => {
      if (shown) return;
      shown = true;
      view.style.opacity = "1";
      if (!still) map.easeTo({ ...camera, duration: ARRIVE_MS, easing: (share) => 1 - (1 - share) ** 3 });
    };
    view.style.opacity = "0";
    // Each city is loaded while the screen is dark, so nobody sees a half-drawn map.
    const timers = [setTimeout(() => {
      map.jumpTo(still ? camera : { ...camera, zoom: camera.zoom - ARRIVE_ZOOM, bearing: camera.bearing - ARRIVE_TURN });
      map.once("idle", show);
      timers.push(setTimeout(show, LONGEST_WAIT_MS));
    }, FADE_MS)];
    const circleAfterArriving = () => { if (shown && !still && !map.isMoving()) circle(); };
    map.on("moveend", circleAfterArriving);
    return () => { timers.forEach(clearTimeout); map.off("idle", show); map.off("moveend", circleAfterArriving); map.stop(); };
  }, [map, camera]);

  return <div ref={container} aria-hidden="true" className={`h-full w-full opacity-0 transition-opacity duration-700 ${CREDIT_LOOK}`} />;
}
