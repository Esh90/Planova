import type { StyleSpecification } from "maplibre-gl";

export const ARCGIS_KEY = process.env.NEXT_PUBLIC_ARCGIS_API_KEY ?? "";
export const hasSatellite = ARCGIS_KEY !== "";

const ARCGIS_STYLE = "https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/imagery";
export const ESRI_CREDIT = "Powered by Esri";

/** Used when there is no ArcGIS key or it is refused, so placing a plot still works. */
export const STREET_MAP: StyleSpecification = {
  version: 8,
  sources: {
    streets: {
      type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 19,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "streets", type: "raster", source: "streets" }],
};

export const basemapStyle = (): string | StyleSpecification =>
  hasSatellite ? `${ARCGIS_STYLE}?token=${encodeURIComponent(ARCGIS_KEY)}` : STREET_MAP;
