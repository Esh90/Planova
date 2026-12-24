"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useState } from "react";
import { classNames, Icon } from "@/ui";
import type { Basemap } from "./basemap";
import { googleCredit } from "./googleTiles";

const OSM = "Houses and roads © OpenStreetMap contributors.";
const LIMIT = "Planova doesn’t check who owns the land or your local building rules.";
const ON_LIGHT = "text-navy-900 [text-shadow:0_0_4px_var(--color-navy-50),0_0_2px_var(--color-navy-50)]";
const ON_DARK = "text-white [text-shadow:0_0_4px_var(--color-navy-950),0_0_2px_var(--color-navy-950)]";

/** Google's credit names the companies behind the pictures in view, so it is asked again after each move. */
function useCredit(map: MapLibreMap | null, { credit, googleSession }: Basemap): string {
  const [current, setCurrent] = useState(credit);
  useEffect(() => {
    if (!map || !googleSession) return;
    let latest = 0;
    const ask = async () => {
      const turn = ++latest, bounds = map.getBounds();
      const view = { north: bounds.getNorth(), south: bounds.getSouth(), east: bounds.getEast(), west: bounds.getWest() };
      try {
        const text = await googleCredit(googleSession, Math.round(map.getZoom()), view);
        if (turn === latest) setCurrent(text);
      } catch (error) {
        console.warn("The picture credit could not be loaded", error);
      }
    };
    void ask();
    map.on("moveend", ask);
    return () => { latest = Infinity; map.off("moveend", ask); };
  }, [map, googleSession]);
  return current;
}

interface MapCreditProps {
  map: MapLibreMap | null;
  basemap: Basemap;
  placed: boolean;
  /** The street map is light, so the words on it are dark. */
  onLight: boolean;
}

/** The names that must stay on the map. On a phone the long part folds behind an "i" button. */
export function MapCredit({ map, basemap, placed, onLight }: MapCreditProps) {
  const credit = useCredit(map, basemap);
  const [open, setOpen] = useState(false);
  const brand = basemap.brand && <p className="shrink-0 font-[Arial,sans-serif] text-[15px] tracking-[-0.02em]">{basemap.brand}</p>;
  return (
    <>
      <div className={classNames("pointer-events-none absolute bottom-4 right-5 hidden items-end justify-between gap-8 text-[10.5px] leading-snug lg:flex", onLight ? ON_LIGHT : ON_DARK, placed ? "left-83" : "left-1/2 justify-end")}>
        {placed && <p>{OSM} {LIMIT}</p>}
        <div className="flex items-baseline gap-3">{brand}<p className="line-clamp-2 max-w-xl">{credit}</p></div>
      </div>
      <div className={classNames("absolute left-4 z-20 flex gap-2 lg:hidden", onLight && placed ? ON_LIGHT : ON_DARK, placed ? "top-18.5 flex-col" : "top-4 items-center")}>
        <button type="button" aria-expanded={open} aria-label="About this map" onClick={() => setOpen(!open)}
          className="grid size-8 place-items-center rounded-full bg-navy-50/90 text-navy-900 focus-visible:outline-2 focus-visible:outline-white"><Icon name={open ? "close" : "info"} className="size-4" /></button>
        {brand}
        {open && <p className="absolute left-0 top-10 w-72 rounded-2xl bg-navy-900/95 p-4 text-xs leading-relaxed text-white [text-shadow:none]">{credit} {OSM} {LIMIT}</p>}
      </div>
    </>
  );
}
