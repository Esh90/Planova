"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { Button, classNames, Icon } from "@/ui";
import type { LngLat } from "./geo";
import { parseCoordinates, type Place } from "./geocode";
import { BOX, FOCUS } from "./glass";
import { loadCity, suggestCityPlaces } from "./city/cityData";
import { searchEverywhere, type Suggestion, suggestPlaces } from "./places";

const NOT_FOUND = "We couldn’t find that place. Try a nearby landmark or area, or choose your plot on the map.";
const OFFLINE = "Place search isn’t answering right now. Enter coordinates such as 33.6495, 72.9968, or choose your plot on the map.";
/** Suggestions start after this many letters, a moment after typing pauses. */
const MIN_LETTERS = 2;
const PAUSE_MS = 180;

interface AddressSearchProps {
  startWith?: string;
  /** Searches at once, for an address that came from another page. */
  searchNow?: boolean;
  /** The big search on the opening screen. The small one rests on the map. */
  large?: boolean;
  /** Where the map is looking, so nearby places come first. */
  near?: LngLat;
  onChoose: (place: Place) => void;
}

const placeOf = (s: Suggestion): Place => ({ label: [s.name, s.context].filter(Boolean).join(", "), position: s.position });

/** The typed words in bold inside a name, so it is clear why it matched. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const at = query.trim() ? text.toLowerCase().indexOf(query.trim().toLowerCase().split(/\s+/)[0]) : -1;
  if (at < 0) return <>{text}</>;
  const length = query.trim().split(/\s+/)[0].length;
  return <>{text.slice(0, at)}<mark className="bg-transparent font-semibold text-navy-900">{text.slice(at, at + length)}</mark>{text.slice(at + length)}</>;
}

export function AddressSearch({ startWith = "", searchNow = false, large = false, near, onChoose }: AddressSearchProps) {
  const listId = useId();
  const [query, setQuery] = useState(startWith);
  const [found, setFound] = useState<{ query: string; places: Suggestion[] } | null>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const pending = useRef<AbortController | null>(null);

  const choose = (place: Place) => { setOpen(false); setMessage(null); setQuery(place.label); onChoose(place); };

  // Suggestions while typing: each new letter cancels the last request.
  const suggest = useEffectEvent((text: string) => {
    pending.current?.abort();
    if (text.trim().length < MIN_LETTERS || parseCoordinates(text)) return;
    const controller = new AbortController();
    pending.current = controller;
    setSearching(true);
    // Islamabad's own places come at once from the saved data; the online search adds the rest when it answers.
    const local = loadCity().then((city) => suggestCityPlaces(city, text)).catch((error: unknown) => {
      console.warn("Islamabad places could not be read", error);
      return [];
    });
    void local.then((places) => {
      if (controller.signal.aborted || places.length === 0) return;
      setFound({ query: text, places }); setActive(0); setMessage(null);
    });
    suggestPlaces(text, controller.signal, near)
      .then(async (online) => {
        const mine = await local;
        const same = (a: Suggestion, b: Suggestion) => a.name.toLowerCase() === b.name.toLowerCase();
        setFound({ query: text, places: [...mine, ...online.filter((place) => !mine.some((own) => same(own, place)))] });
        setActive(0); setMessage(null);
      })
      .catch(async (error: unknown) => {
        if (controller.signal.aborted) return;
        console.warn("Place suggestions failed", error);
        // With Islamabad places already shown, a busy online search needs no warning.
        if ((await local).length === 0) setMessage(OFFLINE);
      })
      .finally(() => { if (pending.current === controller) setSearching(false); });
  });
  useEffect(() => {
    const timer = setTimeout(() => suggest(query), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  async function search() {
    const exact = parseCoordinates(query);
    if (exact) return choose(exact);
    // The best suggestion already on screen is chosen at once, with no second wait.
    const shown = found && found.query === query ? found.places : [];
    if (shown.length > 0) return choose(placeOf(shown[Math.min(active, shown.length - 1)]));
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setSearching(true);
    try {
      const places = await searchEverywhere(query, controller.signal);
      if (places.length > 0) return choose(placeOf(places[0]));
      setMessage(NOT_FOUND);
      setOpen(true);
    } catch (error) {
      if (controller.signal.aborted) return;
      console.warn("Place search failed", error);
      setMessage(OFFLINE);
      setOpen(true);
    } finally {
      setSearching(false);
    }
  }

  const searchAtStart = useEffectEvent(() => { if (searchNow && startWith.trim()) void search(); });
  useEffect(() => {
    const timer = setTimeout(() => searchAtStart());
    return () => clearTimeout(timer);
  }, []);

  const places = found && open ? found.places : [];
  const showList = open && (places.length > 0 || message !== null);
  const onKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && places.length) { event.preventDefault(); setActive((i) => (i + 1) % places.length); }
    else if (event.key === "ArrowUp" && places.length) { event.preventDefault(); setActive((i) => (i - 1 + places.length) % places.length); }
    else if (event.key === "Escape") setOpen(false);
  };
  const label = searching ? "Searching" : "Search";
  return (
    <form role="search" onSubmit={(event) => { event.preventDefault(); void search(); }} className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">Find your plot</label>
      <div className={classNames("flex items-center", large ? "gap-2 rounded-full bg-white p-[0.4em]" : classNames(BOX, "gap-3 rounded-[0.9375rem] p-1.25"),
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2", large ? "has-[input:focus-visible]:outline-white" : "has-[input:focus-visible]:outline-navy-900")}>
        {!large && <button type="submit" aria-label={label} className={classNames("grid size-9.5 shrink-0 place-items-center rounded-[0.6875rem] bg-white hover:bg-sand-100", FOCUS)}><Icon name="search" className="size-4.5" /></button>}
        <input id={`${listId}-input`} value={query} maxLength={200} required placeholder="Address, place or area, anywhere" autoComplete="off"
          role="combobox" aria-expanded={showList} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={places.length ? `${listId}-${active}` : undefined}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          className={classNames("min-w-0 flex-1 truncate bg-transparent text-navy-900 outline-none placeholder:text-navy-400", large ? "pl-[1.2em] placeholder:font-medium" : "pr-3 text-[15px]")} />
        {searching && <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-navy-100 border-t-navy-500" />}
        {large && <Button type="submit" variant="primary" className="min-h-[2.93em] gap-[0.6em] px-[1.6em] text-[1em] text-navy-900 lg:px-[1.75em]"><Icon name="search" className="size-[1.15em]" /><span className="sr-only lg:not-sr-only">Search</span></Button>}
      </div>
      {showList && (
        <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl bg-white text-navy-900 shadow-2xl shadow-navy-950/30">
          {message && places.length === 0 ? <p role="status" className="px-5 py-4 text-[15px] leading-snug">{message}</p> : (
            <ul id={listId} role="listbox" aria-label="Places" className="max-h-80 overflow-y-auto p-1.5">
              {places.map((place, i) => (
                <li key={`${place.name}-${place.position}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <button type="button" tabIndex={-1} onMouseDown={(event) => event.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => choose(placeOf(place))}
                    className={classNames("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", i === active ? "bg-sand-100" : "hover:bg-sand-50")}>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sand-100 text-navy-700"><Icon name="pin" className="size-4.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] text-navy-700"><Highlighted text={place.name} query={query} /></span>
                      {place.context && <span className="block truncate text-[13px] text-navy-400">{place.context}</span>}
                    </span>
                    <span className="shrink-0 rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-medium text-navy-500">{place.kind}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="border-t border-navy-50 px-4 py-2 text-[11px] text-navy-400">Places from OpenStreetMap contributors</p>
        </div>
      )}
    </form>
  );
}
