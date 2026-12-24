"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Button, classNames, Icon } from "@/ui";
import { ARCGIS_KEY } from "./esriTiles";
import { parseCoordinates, type Place, searchPlaces } from "./geocode";
import { BOX, FOCUS } from "./glass";

const NOT_FOUND = "We couldn’t find that address. Choose your plot on the map instead.";
const NO_SEARCH = "Address search is off right now. Enter coordinates such as 33.6495, 72.9968, or choose your plot on the map.";

interface AddressSearchProps {
  startWith?: string;
  /** Searches at once, for an address that came from another page. */
  searchNow?: boolean;
  /** The big search on the opening screen. The small one rests on the map. */
  large?: boolean;
  onChoose: (place: Place) => void;
}

export function AddressSearch({ startWith = "", searchNow = false, large = false, onChoose }: AddressSearchProps) {
  const [query, setQuery] = useState(startWith);
  const [places, setPlaces] = useState<Place[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const choose = (place: Place) => { setPlaces([]); setMessage(null); onChoose(place); };

  async function search() {
    const exact = parseCoordinates(query);
    if (exact) return choose(exact);
    setPlaces([]);
    if (!ARCGIS_KEY) return setMessage(NO_SEARCH);
    setSearching(true);
    try {
      const found = await searchPlaces(query, ARCGIS_KEY);
      setPlaces(found);
      setMessage(found.length ? null : NOT_FOUND);
    } catch (error) {
      console.warn("Address search failed", error);
      setMessage(NO_SEARCH);
    } finally {
      setSearching(false);
    }
  }

  const searchAtStart = useEffectEvent(() => { if (searchNow && startWith.trim()) void search(); });
  useEffect(() => {
    const timer = setTimeout(() => searchAtStart());
    return () => clearTimeout(timer);
  }, []);

  const label = searching ? "Searching" : "Search";
  return (
    <form role="search" onSubmit={(event) => { event.preventDefault(); void search(); }} className="relative">
      <label htmlFor="address" className="sr-only">Find your plot</label>
      <div className={classNames("flex items-center", large ? "gap-2 rounded-full bg-white p-[0.4em]" : classNames(BOX, "gap-3 rounded-[0.9375rem] p-1.25"),
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2", large ? "has-[input:focus-visible]:outline-white" : "has-[input:focus-visible]:outline-navy-900")}>
        {!large && <button type="submit" aria-label={label} disabled={searching} className={classNames("grid size-9.5 shrink-0 place-items-center rounded-[0.6875rem] bg-white hover:bg-sand-100", FOCUS)}><Icon name="search" className="size-4.5" /></button>}
        <input id="address" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={200} required placeholder="Address, area or city" autoComplete="off"
          className={classNames("min-w-0 flex-1 truncate bg-transparent text-navy-900 outline-none placeholder:text-navy-400", large ? "pl-[1.2em] placeholder:font-medium" : "pr-3 text-[15px]")} />
        {large && <Button type="submit" variant="primary" disabled={searching} className="min-h-[2.93em] gap-[0.6em] px-[1.6em] text-[1em] text-navy-900 lg:px-[1.75em]"><Icon name="search" className="size-[1.15em]" /><span className="sr-only lg:not-sr-only">{label}</span></Button>}
      </div>
      {(places.length > 0 || message) && (
        <div role="status" className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl bg-white text-[15px] text-navy-900 shadow-2xl shadow-navy-950/30">
          {message ? <p className="px-5 py-4 leading-snug">{message}</p> : (
            <ul className="p-1.5">
              {places.map((place) => (
                <li key={`${place.label}-${place.position}`}>
                  <button type="button" onClick={() => choose(place)} className="w-full rounded-xl px-3.5 py-2.5 text-left leading-snug hover:bg-sand-100 focus-visible:bg-sand-100 focus-visible:outline-none">{place.label}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
