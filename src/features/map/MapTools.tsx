import type { Map as MapLibreMap } from "maplibre-gl";
import { classNames, Icon } from "@/ui";
import { ARRIVE_RIGHT, FOCUS, GLASS } from "./glass";

interface MapToolsProps { map: MapLibreMap; satellite: boolean; canSwitch: boolean; onSatellite: (on: boolean) => void }

const VIEWS = [{ satellite: true, label: "Satellite" }, { satellite: false, label: "Map" }];

export function MapTools({ map, satellite, canSwitch, onSatellite }: MapToolsProps) {
  const zoom = classNames("grid size-10 place-items-center rounded-[0.625rem] hover:bg-white/60", FOCUS);
  return (
    <div className={classNames("absolute right-2.5 top-17.5 z-10 flex gap-2 lg:right-3 lg:top-18", ARRIVE_RIGHT, "delay-100")}>
      {canSwitch && (
        <div role="group" aria-label="Map view" className={classNames("flex rounded-[0.8125rem] p-1", GLASS)}>
          {VIEWS.map((view) => (
            <button key={view.label} type="button" aria-pressed={view.satellite === satellite} onClick={() => onSatellite(view.satellite)}
              className={classNames("min-h-8.5 rounded-[0.625rem] px-3.5 text-sm font-medium transition-colors", FOCUS, view.satellite === satellite ? "bg-navy-800 text-white" : "hover:bg-white/60")}>{view.label}</button>
          ))}
        </div>
      )}
      <div className={classNames("flex rounded-[0.8125rem]", GLASS)}>
        <button type="button" aria-label="Zoom in" onClick={() => map.zoomIn()} className={zoom}><Icon name="plus" className="size-4.5" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => map.zoomOut()} className={zoom}><Icon name="minus" className="size-4.5" /></button>
      </div>
    </div>
  );
}
