"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Button, classNames, FIELD, Icon, Notice } from "@/ui";
import { ARCGIS_KEY, hasSatellite } from "./basemap";
import { parseCoordinates, type Place, searchPlaces } from "./geocode";

const NOT_FOUND = "We couldn't find that address. Move the map and tap your plot instead.";
const NO_SEARCH = "Address search is off right now. Enter coordinates such as 33.6495, 72.9968, or tap your plot on the map.";

interface AddressSearchProps {
  startWith?: string;
  /** The big search on the opening screen, which has its own heading. */
  large?: boolean;
  onChoose: (place: Place) => void;
}

export function AddressSearch({ startWith = "", large = false, onChoose }: AddressSearchProps) {
  const [query, setQuery] = useState(startWith);
  const [places, setPlaces] = useState<Place[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const choose = (place: Place) => { setPlaces([]); setMessage(null); onChoose(place); };

  async function search() {
    const exact = parseCoordinates(query);
    if (exact) return choose(exact);
    setPlaces([]);
    if (!hasSatellite) return setMessage(NO_SEARCH);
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

  const searchAtStart = useEffectEvent(() => { if (startWith.trim()) void search(); });
  useEffect(() => {
    const timer = setTimeout(() => searchAtStart());
    return () => clearTimeout(timer);
  }, []);

  return (
    <form onSubmit={(event) => { event.preventDefault(); void search(); }} className="space-y-2">
      <label htmlFor="address" className={large ? "sr-only" : "block text-sm font-semibold text-navy-900"}>Find your plot</label>
      <div className="flex gap-2">
        <input id="address" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={200} required
          placeholder="Address, area or city" className={classNames(FIELD, "min-w-0 flex-1", large && "min-h-13 text-lg")} />
        <Button type="submit" variant={large ? "primary" : "navy"} className={large ? "min-h-13" : undefined} disabled={searching}><Icon name="search" className="size-4" />{searching ? "Searching" : "Search"}</Button>
      </div>
      {places.length > 0 && (
        <ul className="divide-y divide-navy-50 overflow-hidden rounded-md border border-navy-100 bg-white">
          {places.map((place) => (
            <li key={`${place.label}-${place.position}`}>
              <button type="button" onClick={() => choose(place)} className="w-full px-3 py-2.5 text-left text-sm text-navy-900 hover:bg-sand-50">{place.label}</button>
            </li>
          ))}
        </ul>
      )}
      {message && <Notice>{message}</Notice>}
    </form>
  );
}
