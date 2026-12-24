"use client";

import { useRef, useState } from "react";
import { Button, classNames, Icon } from "@/ui";
import { formatFeet } from "@/ui/units";
import { ARRIVE, BOX } from "./glass";
import { type LayoutPlot, readLayout } from "./layoutImport";
import type { PlotSpot } from "./plotFinder";
import type { PlotSize } from "./plotSizes";
import { CITY_NEAR_METRES } from "./city/cityData";

interface PlotChoiceProps {
  size: PlotSize;
  spots: PlotSpot[];
  finding: boolean;
  couldNotLoad: boolean;
  official: boolean;
  builtOfficial: number;
  chosen: boolean;
  /** In Islamabad: the vacant plots of this size across the city, or null for a size that isn't a standard one. */
  city: { total: number | null; place?: string } | null;
  onImport: (plots: LayoutPlot[]) => void;
  onClearLayout: () => void;
  onRetry: () => void;
  className?: string;
}

/** How many real plots are on offer here, and a way to bring in a society's official plot layout. */
export function PlotChoice({ size, spots, finding, couldNotLoad, official, builtOfficial, chosen, city, onImport, onClearLayout, onRetry, className }: PlotChoiceProps) {
  const input = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const sizeText = `${formatFeet(size.width)} × ${formatFeet(size.depth)}`;
  const read = async (file: File) => {
    try {
      const plots = readLayout(await file.text(), file.name);
      if (plots.length === 0) return setImportError("No plot outlines were found in that file.");
      setImportError(null);
      onImport(plots);
    } catch (error) {
      console.warn("The layout file could not be read", error);
      setImportError("That file couldn’t be read. Use a GeoJSON or KML file of plot outlines.");
    }
  };
  const status = couldNotLoad ? "The map data for this area didn’t load, so vacant plots can’t be found right now."
    : finding ? "Finding the vacant plots here…"
    : official ? `${spots.length} plot${spots.length === 1 ? "" : "s"} free in this layout${builtOfficial ? `, ${builtOfficial} already built on` : ""}. Tap one on the map.`
    : city && city.total === null ? "Islamabad’s vacant plots are worked out for the standard sizes. Pick one above to see them all."
    : city?.place && spots.length ? `${spots.length} vacant ${sizeText} plot${spots.length === 1 ? "" : "s"} in ${city.place}, of ${city.total?.toLocaleString("en")} across Islamabad. Tap one on the map.`
    : city?.place ? `No vacant ${sizeText} plot in ${city.place}: it is built up. Try another size, or zoom out to the green markers.`
    : city && spots.length ? `${spots.length} vacant ${sizeText} plot${spots.length === 1 ? "" : "s"} within ${CITY_NEAR_METRES} m, of ${city.total?.toLocaleString("en")} across Islamabad. Tap one, or zoom out to see them all.`
    : city ? `No vacant ${sizeText} plot within ${CITY_NEAR_METRES} m. Zoom out: the green markers show the ${city.total?.toLocaleString("en")} across Islamabad.`
    : spots.length ? `${spots.length} vacant ${sizeText} plot${spots.length === 1 ? "" : "s"} on residential land here. Tap one on the map.`
    : `No vacant ${sizeText} plot here. Try another size, or tap a nearby street.`;
  return (
    <section aria-label="Plots here" className={classNames(BOX, ARRIVE, "p-4", className)}>
      <h2 className="text-[15px] font-medium">{chosen ? "Plot chosen" : official ? "Official plot layout" : "Vacant plots here"}</h2>
      <p role="status" className="mt-1 text-[13px] leading-snug text-navy-500">{status}</p>
      {couldNotLoad && <Button size="small" variant="outline" className="mt-2" onClick={onRetry}>Try again</Button>}
      {/* Islamabad's plots are already known, so the official layout import is for other cities. */}
      {!city && (
      <div className="mt-3 flex flex-wrap gap-2">
        <input ref={input} type="file" accept=".geojson,.json,.kml" className="sr-only" aria-label="Official plot layout file"
          onChange={(event) => { const file = event.target.files?.[0]; if (file) void read(file); event.target.value = ""; }} />
        <Button size="small" variant="outline" onClick={() => input.current?.click()}><Icon name="plus" className="size-4" />Use an official layout</Button>
        {official && <Button size="small" variant="quiet" onClick={onClearLayout}>Back to vacant plots</Button>}
      </div>
      )}
      {!city && (
        <p className="mt-2 text-[11.5px] leading-snug text-navy-400">
          Planned societies such as DHA, Bahria or a CDA sector have fixed plots. Load their layout (GeoJSON or KML, from the society or your surveyor) to choose from those exact plots.
        </p>
      )}
      {city && (
        <p className="mt-1.5 text-[11.5px] leading-snug text-navy-400">
          Vacant means open land zoned for homes. Check the owner and CDA or society approval before you buy.
        </p>
      )}
      {importError && <p role="alert" className="mt-1 text-[12px] text-problem">{importError}</p>}
    </section>
  );
}
