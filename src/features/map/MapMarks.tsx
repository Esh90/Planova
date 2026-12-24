"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import type { ReactNode } from "react";
import type { Neighbour, Plot, Vec2 } from "@/core/contracts";
import { classNames, Icon } from "@/ui";
import { formatMetres, metresToFeet } from "@/ui/units";
import { planToLngLat } from "./geo";
import { FOCUS } from "./glass";
import { MapPin } from "./MapPin";
import { roadLabels } from "./roads";
import type { Road } from "./roadList";

interface MapMarksProps {
  map: MapLibreMap;
  plot: Plot;
  neighbours: Neighbour[];
  roads: Road[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const APPEAR = "transition-[opacity,scale] duration-500 delay-(--wait) starting:scale-75 starting:opacity-0 motion-reduce:transition-none";
/** The marks come after the boxes at the side. */
const WAIT = "[--wait:0.5s]";
const GAP = 9;
/** Floor labels closer together than this would cover each other. */
const LABEL_SPACE = 15;
/** The depth is written near the road, away from the labels of the houses on both sides. */
const DEPTH_LABEL_AT = 0.14;

const middle = (points: Vec2[]): Vec2 => [points.reduce((sum, [x]) => sum + x, 0) / points.length, points.reduce((sum, [, y]) => sum + y, 0) / points.length];

/** Puts a label just outside the plot, whatever its size. `right` and `into` give the direction as seen from the road. */
function Outside({ map, plot, at, right, into, children }: { map: MapLibreMap; plot: Plot; at: Vec2; right: number; into: number; children: ReactNode }) {
  const angle = (plot.bearingDeg * Math.PI) / 180;
  const x = right * Math.cos(angle) + into * Math.sin(angle), y = right * Math.sin(angle) - into * Math.cos(angle);
  return <MapPin map={map} position={planToLngLat(plot, at)} offset={[x * GAP, y * GAP]}><div style={{ translate: `${x * 50}% ${y * 50}%` }}>{children}</div></MapPin>;
}

/** The house next door, and one more that is far enough away to have its own label. */
function labelled(neighbours: Neighbour[], plot: Plot, selectedId: string | null) {
  const houses = neighbours.map((house) => ({ ...house, at: middle(house.footprint) }));
  const chosen = houses.find(({ id }) => id === selectedId);
  const another = houses.find(({ at }) => [chosen?.at, [plot.width / 2, plot.depth / 2]].every((other) => !other || Math.hypot(at[0] - other[0], at[1] - other[1]) > LABEL_SPACE));
  return [chosen, another].filter((house) => house !== undefined);
}

function Size({ metres }: { metres: number }) {
  return (
    <p className={classNames("whitespace-nowrap rounded-lg bg-navy-900 px-2.5 py-1 text-[13px] font-medium text-white", APPEAR, WAIT)}>
      {Math.round(metresToFeet(metres))} ft<span className="ml-1.5 hidden text-xs font-normal text-navy-100 lg:inline">{formatMetres(metres)}</span>
    </p>
  );
}

/** Everything written on the map: the plot, its size, the floors next door and the street names. */
export function MapMarks({ map, plot, neighbours, roads, selectedId, onSelect }: MapMarksProps) {
  const { width, depth } = plot;
  return (
    <>
      {roadLabels(roads, plot.center).map(({ name, position, angle }) => (
        <MapPin key={name} map={map} position={position} turn={angle}>
          <p className={classNames("pointer-events-none whitespace-nowrap text-sm font-medium text-white [text-shadow:0_0_5px_var(--color-navy-900),0_0_2px_var(--color-navy-900),0_1px_9px_var(--color-navy-900)]", APPEAR, WAIT)}>{name}</p>
        </MapPin>
      ))}
      {labelled(neighbours, plot, selectedId).map(({ id, floors, at }) => (
        <MapPin key={id} map={map} position={planToLngLat(plot, at)}>
          <button type="button" onClick={() => onSelect(id)} aria-pressed={id === selectedId}
            className={classNames("flex items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-3 text-[13px] font-medium shadow-lg shadow-navy-950/20 max-lg:hidden", FOCUS, APPEAR, WAIT,
              id === selectedId ? "bg-navy-800 text-white" : "bg-white/95 text-navy-900")}>
            <span className={classNames("grid size-5.5 place-items-center rounded-full", id === selectedId ? "bg-white/15" : "bg-sand-200")}><Icon name="building" className="size-3.5" /></span>
            {floors} {floors === 1 ? "floor" : "floors"}
          </button>
        </MapPin>
      ))}
      <Outside map={map} plot={plot} at={[width / 2, 0]} right={0} into={-1}><Size metres={width} /></Outside>
      <Outside map={map} plot={plot} at={[width, depth * DEPTH_LABEL_AT]} right={1} into={0}><Size metres={depth} /></Outside>
      <Outside map={map} plot={plot} at={[width / 2, depth]} right={0} into={1}>
        <p className={classNames("flex items-center gap-2 whitespace-nowrap rounded-full bg-sand-500 py-2 pl-2 pr-4 text-[15px] font-medium text-navy-900 shadow-lg shadow-navy-950/20", APPEAR, WAIT)}>
          <span className="grid size-6 place-items-center rounded-full bg-navy-900 text-sand-500"><Icon name="home" className="size-4" /></span>Your plot
        </p>
      </Outside>
    </>
  );
}
