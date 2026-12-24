"use client";

import { useEffect, useMemo, useState } from "react";
import type { Neighbour, Plot } from "@/core/contracts";
import { classNames, Stage } from "@/ui";
import { AddressSearch } from "./AddressSearch";
import { type Basemap, loadBasemap } from "./basemap";
import { DEMO_PLOT } from "./demoPlot";
import type { LngLat } from "./geo";
import { ARRIVE_RIGHT, BOX, RISE } from "./glass";
import { OpeningScreen } from "./OpeningScreen";
import { type LandStatus, landStatus, nearestFreeSpot, publicLandAt } from "./landCheck";
import { PlotBoxes } from "./PlotBoxes";
import { PlotMap } from "./PlotMap";
import { PLOT_PRESETS } from "./plotSizes";
import { majorRoads } from "./roadList";
import { bearingFromRoad, nearestRoad } from "./roads";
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
const NO_SATELLITE = "Satellite pictures are off right now, so you see a street map. You can still place your plot.";
const MAP_FAILED = "Part of the map didn’t load. You can still search for your plot and set its size.";

/** Step 1: find the plot, place it on open land and set its size. It turns to face its road by itself, and can be turned by hand. */
export function MapStep({ initialPlot, find, onConfirm }: MapStepProps) {
  const [basemap, setBasemap] = useState<Basemap | null>(null);
  const [plot, setPlot] = useState<Plot | null>(initialPlot);
  const [opening, setOpening] = useState(!initialPlot);
  const [trip, setTrip] = useState({ key: initialPlot ? 1 : 0, far: true });
  const [reached, setReached] = useState(0);
  const [mapFailed, setMapFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** A new plot turns to the nearest road by itself, until the user turns it. */
  const [needsTurn, setNeedsTurn] = useState(false);
  const { neighbours, origin, loading, failed, buildings, publicLand, setFloors, remove } = useNeighbours(plot);
  const { roads, ready, failed: roadsFailed } = useRoads(plot?.center ?? null);
  // A plot may only stand on open land: never on a mapped building or across a road.
  const publicKind = useMemo(() => (plot && publicLand ? publicLandAt(plot, publicLand) : null), [plot, publicLand]);
  // When the map data didn't load, the land is reported as unchecked rather than passed as free.
  const land: LandStatus = useMemo(() => (roadsFailed || failed ? "unchecked"
    : plot && buildings ? (publicKind ? "public" : landStatus(plot, buildings, roads)) : "unknown"), [plot, buildings, roads, publicKind, roadsFailed, failed]);
  const checking = plot !== null && !failed && (buildings === null || !ready);
  const sun = useSun(plot, neighbours);
  const nextDoor = neighbours.find(({ id }) => id === selectedId) ?? neighbours[0] ?? null;

  useEffect(() => {
    let wanted = true;
    void loadBasemap().then((loaded) => { if (wanted) setBasemap(loaded); });
    return () => { wanted = false; };
  }, []);

  // A map that never answers must not keep the search and the boxes away.
  useEffect(() => {
    if (reached >= trip.key) return;
    const timer = setTimeout(() => setReached(trip.key), LONGEST_WAIT_MS);
    return () => clearTimeout(timer);
  }, [reached, trip.key]);

  // Done while drawing, so the plot is never shown the wrong way round first.
  if (ready && needsTurn && plot) {
    setNeedsTurn(false);
    const bearingDeg = bearingFromRoad(majorRoads(roads), plot.center);
    if (bearingDeg !== null) setPlot({ ...plot, bearingDeg });
  }

  const goTo = (next: Plot, far: boolean) => { setOpening(false); setSelectedId(null); setPlot(next); setTrip(({ key }) => ({ key: key + 1, far })); };
  const newPlot = ([lng, lat]: LngLat, address?: string): Plot => ({ width: plot?.width ?? DEFAULT_SIZE.width, depth: plot?.depth ?? DEFAULT_SIZE.depth, bearingDeg: 0, center: { lat, lng }, address });
  const jumpTo = (position: LngLat, address: string) => { setNeedsTurn(true); goTo(newPlot(position, address), true); };
  const place = (position: LngLat) => {
    // Wherever it goes, the plot first turns to face its nearest road; it can then be turned by hand.
    setNeedsTurn(true);
    if (plot) return setPlot({ ...plot, center: { lng: position[0], lat: position[1] } });
    setNeedsTurn(true);
    goTo(newPlot(position), false);
  };
  const change = (next: Partial<Plot>) => {
    if (!plot) return;
    if (next.bearingDeg !== undefined) setNeedsTurn(false);
    setPlot({ ...plot, ...next });
  };

  const neighbourMessage = loading ? "Finding the houses around you…" : failed ? "We couldn’t load the houses around you. You can continue without them."
    : origin === "typical" ? "No houses are mapped here, so these are typical ones." : null;
  const notice = basemap && !basemap.satellite ? NO_SATELLITE : mapFailed ? MAP_FAILED : null;
  // The map comes first: everything that rests on it waits until it is drawn and still.
  const hasBoxes = plot !== null && reached > 0;
  const hasSearch = !opening && (hasBoxes || !plot || !trip.far);

  return (
    <Stage>
      {basemap && (
        <PlotMap basemap={basemap} plot={plot} neighbours={neighbours} roads={plot ? roads : []} shade={sun.shade} opening={opening} selectedId={nextDoor?.id ?? null}
          trip={trip} reached={reached} onReached={setReached} hasTools={hasSearch} onPlace={place} onSelectNeighbour={setSelectedId} onError={() => setMapFailed(true)}
          blocked={land === "building" || land === "road" || land === "public"} />
      )}
      {!basemap && !opening && <p role="status" className={classNames(RISE, "absolute inset-0 grid place-items-center text-navy-100 delay-700")}>Loading the map…</p>}
      {opening && (
        <OpeningScreen onExplore={() => setOpening(false)} onDemo={() => { setNeedsTurn(false); goTo(DEMO_PLOT, true); }}>
          <AddressSearch large startWith={find} searchNow onChoose={({ position, label }) => jumpTo(position, label)} />
        </OpeningScreen>
      )}
      {hasSearch && (
        <div className={classNames("absolute inset-x-2.5 top-2.5 z-20 lg:left-auto lg:right-3 lg:top-3 lg:w-98", ARRIVE_RIGHT)}>
          <AddressSearch key={plot?.address} startWith={plot?.address} near={plot ? [plot.center.lng, plot.center.lat] : undefined} onChoose={({ position, label }) => jumpTo(position, label)} />
        </div>
      )}
      {!opening && !plot && <h1 className={classNames(BOX, RISE, "absolute bottom-16 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-6 py-3 font-medium")}>Zoom in and tap your plot</h1>}
      {hasBoxes && (
        <>
          <h1 className="sr-only">Your plot</h1>
          <PlotBoxes plot={plot} sun={sun} road={nearestRoad(majorRoads(roads), plot.center)?.name ?? null} neighbour={nextDoor} neighbourMessage={neighbourMessage} loading={loading}
            onChange={change} onFloors={setFloors} onRemove={remove} onConfirm={() => onConfirm(plot, neighbours)}
            land={land} landKind={publicKind} checking={checking} onMoveToFree={() => {
              const spot = buildings && nearestFreeSpot(plot, buildings, roads, publicLand ?? []);
              if (spot) { setNeedsTurn(true); setPlot(spot); }
            }} />
        </>
      )}
      {notice && hasSearch && <p role="status" className={classNames(BOX, "absolute inset-x-2.5 top-36 z-10 px-4 py-2.5 text-sm lg:left-83 lg:right-auto lg:top-3 lg:max-w-sm")}>{notice}</p>}
    </Stage>
  );
}
