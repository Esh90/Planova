"use client";

import { useEffect, useMemo, useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { classNames, Stage } from "@/ui";
import { AddressSearch } from "./AddressSearch";
import { type Basemap, loadBasemap } from "./basemap";
import { type City, CITY_NEAR_METRES, boundsOf, cityPoints, citySpot, citySpotsIn, citySpotsNear, findPlace, inCity, isCitySpot, loadCity, presetOf } from "./city/cityData";
import { LandLegend } from "./city/LandLegend";
import { DEMO_START } from "./demoPlot";
import type { LngLat } from "./geo";
import { ARRIVE_RIGHT, BOX, RISE } from "./glass";
import { OpeningScreen } from "./OpeningScreen";
import { type LandStatus, landStatus, publicLandAt } from "./landCheck";
import { type LayoutPlot, isBuiltOn, layoutSpot } from "./layoutImport";
import { PlotBoxes } from "./PlotBoxes";
import { type LandData, type PlotSpot, findPlots } from "./plotFinder";
import { PlotMap } from "./PlotMap";
import { PLOT_PRESETS, type PlotSize } from "./plotSizes";
import { majorRoads } from "./roadList";
import { nearestRoad } from "./roads";
import { useNeighbours } from "./useNeighbours";
import { useRoads } from "./useRoads";
import { useSun } from "./useSun";

interface MapStepProps {
  initialPlot: Plot | null;
  /** An address typed on another page. */
  find?: string;
  onConfirm: (plot: Plot, neighbours: Neighbour[]) => void;
}

const [DEFAULT_SIZE] = PLOT_PRESETS;
const LONGEST_WAIT_MS = 10_000;
/** Islamabad plots offered around the place looked at, at most. */
const MOST_CITY_SPOTS = 60;
const NO_SATELLITE = "Satellite pictures are off right now, so you see a street map. You can still choose a plot.";
const MAP_FAILED = "Part of the map didn’t load. You can still search for your plot and set its size.";

/** `name` is what was searched for, such as "F-7", so a whole sector can be shown. */
interface Area { center: LngLat; address?: string; name?: string }
const nameOf = (label: string) => label.split(",")[0].trim();
/** At most this many plots of a searched place are listed and drawn as outlines; the markers show them all. */
const MOST_PLACE_SPOTS = 200;
const keyOf = ({ center: [lng, lat] }: Area) => `${lng.toFixed(6)},${lat.toFixed(6)}`;

/**
 * Step 1: find the area, then choose a real plot in it. In a planned society the plots come from its
 * official layout, at their own sizes; elsewhere the app finds the vacant plots of the chosen size
 * along the streets, on residential land. Plots can't be moved or turned: they are where they are.
 */
export function MapStep({ initialPlot, find, onConfirm }: MapStepProps) {
  const [basemap, setBasemap] = useState<Basemap | null>(null);
  const [area, setArea] = useState<Area | null>(initialPlot ? { center: [initialPlot.center.lng, initialPlot.center.lat], address: initialPlot.address } : null);
  const [size, setSize] = useState<PlotSize>(initialPlot ? { width: initialPlot.width, depth: initialPlot.depth } : DEFAULT_SIZE);
  const [chosen, setChosen] = useState<PlotSpot | null>(initialPlot ? { id: "chosen", plot: initialPlot, road: null, official: false } : null);
  const [layout, setLayout] = useState<LayoutPlot[] | null>(null);
  const [opening, setOpening] = useState(!initialPlot);
  const [trip, setTrip] = useState({ key: initialPlot ? 1 : 0, far: true });
  const [reached, setReached] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<{ key: string; land: LandData } | null>(null);
  const [city, setCity] = useState<City | null>(null);
  const [landUse, setLandUse] = useState(false);

  // Kept as the same objects between renders, since fetching the land around them follows their identity.
  const areaPlot = useMemo((): Plot | null => (area
    ? { center: { lng: area.center[0], lat: area.center[1] }, width: size.width, depth: size.depth, bearingDeg: 0, address: area.address } : null), [area, size]);
  const plot = useMemo((): Plot | null => (chosen ? { ...chosen.plot, address: area?.address ?? chosen.plot.address } : null), [chosen, area]);
  // Land data is fetched around the chosen plot, or around the area while none is chosen.
  const probe = plot ?? areaPlot;
  const { neighbours, origin, loading, failed, buildings, publicLand, residential, reach, setFloors, remove } = useNeighbours(probe);
  const { roads, ready, failed: roadsFailed } = useRoads(probe?.center ?? null);
  const sun = useSun(plot, neighbours);
  const nextDoor = neighbours.find(({ id }) => id === selectedId) ?? neighbours[0] ?? null;

  // The plots on offer are worked out once per area, from the land around it, so they stay put while one is chosen.
  if (!chosen && area && buildings && publicLand && residential && ready && !roadsFailed && snapshot?.key !== keyOf(area)) {
    setSnapshot({ key: keyOf(area), land: { buildings, roads, publicLand, residential, reach } });
  }
  const land = area && snapshot?.key === keyOf(area) ? snapshot.land : null;
  // In Islamabad the vacant plots of the standard sizes are already known, for the whole city.
  const preset = presetOf(size);
  const cityPlots = useMemo(() => (city && preset ? cityPoints(city, preset) : null), [city, preset]);
  const cityMode = city !== null && preset !== null && area !== null && !layout && inCity(city, area.center);
  const cityTotal = city && preset ? city.data.sizes[preset]?.length ?? 0 : null;
  // The sector or society searched for, outlined in red and, until a plot is chosen, framed whole.
  const place = useMemo(() => (city && area && inCity(city, area.center) ? findPlace(city, area.name, area.center) : null), [city, area]);
  const frame = useMemo(() => (place?.exact && !chosen ? boundsOf(place.place) : null), [place, chosen]);
  const officialSpots = useMemo(() => (layout ? layout.map((p, i) => layoutSpot(p, i, land?.roads ?? [])) : []), [layout, land]);
  const spots = useMemo((): PlotSpot[] => {
    if (layout) return officialSpots.filter((spot) => !land || !isBuiltOn(spot, land.buildings));
    if (cityMode && city && preset && place?.exact) return citySpotsIn(city, preset, place.place, MOST_PLACE_SPOTS);
    if (cityMode && city && preset && area) return citySpotsNear(city, preset, area.center, CITY_NEAR_METRES, MOST_CITY_SPOTS);
    return area && land ? findPlots(area.center, size, land) : [];
  }, [layout, officialSpots, area, land, size, cityMode, city, preset, place]);
  const builtOfficial = layout ? officialSpots.length - spots.length : 0;

  useEffect(() => {
    let wanted = true;
    void loadBasemap().then((loaded) => { if (wanted) setBasemap(loaded); });
    void loadCity().then((loaded) => { if (wanted) setCity(loaded); }, (error: unknown) => console.warn("The Islamabad plots could not be loaded", error));
    return () => { wanted = false; };
  }, []);

  // A map that never answers must not keep the search and the boxes away.
  useEffect(() => {
    if (reached >= trip.key) return;
    const timer = setTimeout(() => setReached(trip.key), LONGEST_WAIT_MS);
    return () => clearTimeout(timer);
  }, [reached, trip.key]);

  const lookAt = (center: LngLat, address: string | undefined, far: boolean, name?: string) => {
    setOpening(false);
    setSelectedId(null);
    setChosen(null);
    setArea({ center, address, name });
    setTrip(({ key }) => ({ key: key + 1, far }));
  };
  const choose = (spot: PlotSpot) => { setSelectedId(null); setChosen(spot); };
  const chooseCityPlot = (index: number) => {
    const spot = city && preset ? citySpot(city, preset, index) : null;
    if (!spot) return;
    const address = [spot.road, spot.area, "Islamabad"].filter(Boolean).join(", ");
    setOpening(false);
    setSelectedId(null);
    setArea({ center: [spot.plot.center.lng, spot.plot.center.lat], address });
    setChosen(spot);
    setTrip(({ key }) => ({ key: key + 1, far: false }));
  };
  const changeSize = (next: PlotSize) => {
    setSize(next);
    if (chosen && !chosen.official) setChosen(null);
  };
  const importLayout = (plots: LayoutPlot[]) => {
    setLayout(plots);
    setChosen(null);
    const all = plots.flatMap(({ outline }) => outline);
    const middle: LngLat = [all.reduce((s, [x]) => s + x, 0) / all.length, all.reduce((s, [, y]) => s + y, 0) / all.length];
    setArea({ center: middle, address: area?.address });
    setTrip(({ key }) => ({ key: key + 1, far: true }));
  };

  // The chosen plot is checked again on its own ground, as a last safeguard.
  const publicKind = useMemo(() => (plot && publicLand ? publicLandAt(plot, publicLand) : null), [plot, publicLand]);
  // An Islamabad plot was checked when the data was built, so it stays usable when the live map data is down.
  const landState: LandStatus = useMemo(() => (roadsFailed || failed ? (chosen && isCitySpot(chosen) ? "free" : "unchecked")
    : plot && buildings ? (publicKind ? "public" : landStatus(plot, buildings, roads)) : "unknown"), [plot, buildings, roads, publicKind, roadsFailed, failed, chosen]);
  const checking = plot !== null && !failed && (buildings === null || !ready);
  const finding = area !== null && !layout && !cityMode && !land && !(failed || roadsFailed);

  const neighbourMessage = loading ? "Finding the houses around you…" : failed ? "We couldn’t load the houses around you. You can continue without them."
    : origin === "typical" ? "No houses are mapped here, so these are typical ones." : null;
  const notice = basemap && !basemap.satellite ? NO_SATELLITE : mapFailed ? MAP_FAILED : null;
  const focus = plot ?? areaPlot;
  // The map comes first: everything that rests on it waits until it is drawn and still.
  const hasBoxes = focus !== null && reached > 0;
  const hasSearch = !opening && (hasBoxes || !focus || !trip.far);

  return (
    <Stage>
      {basemap && (
        <PlotMap basemap={basemap} plot={plot} neighbours={neighbours} roads={focus ? roads : []} shade={sun.shade} opening={opening} selectedId={nextDoor?.id ?? null}
          trip={trip} reached={reached} onReached={setReached} hasTools={hasSearch} onPlace={(position) => lookAt(position, undefined, false)}
          onSelectNeighbour={setSelectedId} onError={() => setMapFailed(true)} blocked={landState === "building" || landState === "road" || landState === "public"}
          focus={focus} spots={spots} chosenId={chosen?.id ?? null} onChooseSpot={choose} cityPlots={cityPlots} onChooseCityPlot={chooseCityPlot} landUse={landUse} searched={place?.place ?? null} frame={frame} />
      )}
      {!basemap && !opening && <p role="status" className={classNames(RISE, "absolute inset-0 grid place-items-center text-navy-100 delay-700")}>Loading the map…</p>}
      {opening && (
        <OpeningScreen onExplore={() => setOpening(false)} onDemo={() => lookAt(DEMO_START.center, DEMO_START.address, true)}>
          <AddressSearch large startWith={find} searchNow onChoose={({ position, label }) => lookAt(position, label, true, nameOf(label))} />
        </OpeningScreen>
      )}
      {hasSearch && (
        <div className={classNames("absolute inset-x-2.5 top-2.5 z-20 lg:left-auto lg:right-3 lg:top-3 lg:w-98", ARRIVE_RIGHT)}>
          <AddressSearch key={area?.address} startWith={area?.address} near={area?.center} onChoose={({ position, label }) => lookAt(position, label, true, nameOf(label))} />
        </div>
      )}
      {!opening && !focus && <h1 className={classNames(BOX, RISE, "absolute bottom-16 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-6 py-3 font-medium")}>Search, or tap the area where you want a plot</h1>}
      {hasBoxes && (
        <>
          <h1 className="sr-only">Choose your plot</h1>
          <PlotBoxes plot={plot} size={size} spots={spots} finding={finding} couldNotLoad={(failed || roadsFailed) && !land && !cityMode} official={layout !== null}
            city={cityMode ? { total: cityTotal ?? 0, place: place?.exact ? place.place.name : undefined } : city && area && !preset && inCity(city, area.center) ? { total: null } : null} area={chosen?.area ?? null}
            builtOfficial={builtOfficial} onImport={importLayout} onClearLayout={() => { setLayout(null); setChosen(null); }}
            sun={sun} road={plot ? nearestRoad(majorRoads(roads), plot.center)?.name ?? chosen?.road ?? null : null} neighbour={nextDoor} neighbourMessage={neighbourMessage} loading={loading}
            onSize={changeSize} onFloors={setFloors} onRemove={remove} onConfirm={() => plot && onConfirm(plot, neighbours)}
            onRetry={() => area && lookAt(area.center, area.address, false, area.name)} land={landState} landKind={publicKind} checking={checking} />
        </>
      )}
      {city && hasSearch && <LandLegend visible={landUse} onToggle={setLandUse} />}
      {notice && hasSearch && <p role="status" className={classNames(BOX, "absolute inset-x-2.5 top-36 z-10 px-4 py-2.5 text-sm lg:left-83 lg:right-auto lg:top-3 lg:max-w-sm")}>{notice}</p>}
    </Stage>
  );
}
