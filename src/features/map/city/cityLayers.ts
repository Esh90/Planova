import type { ExpressionSpecification, GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { LAND_CATEGORIES } from "../landKinds";
import { token } from "../mapStyle";
import { type CityPlace, LAND_URL } from "./cityData";

export const LAND_FILL = "land-fill";
const LAND_LINE = "land-line";
export const CITY_SOURCE = "city-plots";
export const CITY_CLUSTERS = "city-clusters";
export const CITY_POINTS = "city-points";
const PLACE_SOURCE = "place";

/** Markers this many pixels apart join into one that counts them, until this zoom, where every plot shows. */
const CLUSTER_RADIUS = 56;
const CLUSTER_MAX_ZOOM = 16;
/** Land use fades as the camera comes close, so the satellite picture of the street shows through. */
const CLOSE_FADE: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 17, 1, 18.5, 0.35];
const LAND_FADE: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 11, 0.42, 15, 0.3, 18, 0.12];

// A colour for each category. The expression types can't follow a list built from the categories, hence the cast.
const categoryColour = (): ExpressionSpecification =>
  ["match", ["get", "category"], ...LAND_CATEGORIES.flatMap((category) => [category, token(`land-${category}`)]), token("navy-300")] as unknown as ExpressionSpecification;

/** The land-use areas of Islamabad and its vacant plots, under the plot layers. Hidden until asked for. */
export function addCityLayers(map: MapLibreMap): void {
  map.addSource("land-use", { type: "geojson", data: LAND_URL });
  map.addSource(CITY_SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: true, clusterRadius: CLUSTER_RADIUS, clusterMaxZoom: CLUSTER_MAX_ZOOM });
  map.addLayer({ id: LAND_FILL, type: "fill", source: "land-use", layout: { visibility: "none" }, paint: { "fill-color": categoryColour(), "fill-opacity": LAND_FADE } });
  map.addLayer({ id: LAND_LINE, type: "line", source: "land-use", layout: { visibility: "none" }, paint: { "line-color": categoryColour(), "line-width": 1, "line-opacity": 0.7 } });
  // The boundary of the sector or society searched for: a bright red line over a faint wash.
  map.addSource(PLACE_SOURCE, { type: "geojson", data: { type: "FeatureCollection", features: [] } });
  map.addLayer({ id: "place-fill", type: "fill", source: PLACE_SOURCE, paint: { "fill-color": token("problem"), "fill-opacity": 0.06 } });
  map.addLayer({ id: "place-line", type: "line", source: PLACE_SOURCE, layout: { "line-join": "round" }, paint: { "line-color": token("problem"), "line-width": 3.2 } });
  map.addLayer({
    id: CITY_CLUSTERS, type: "circle", source: CITY_SOURCE, filter: ["has", "point_count"],
    paint: {
      "circle-color": token("plot"), "circle-opacity": 0.92, "circle-stroke-color": token("navy-900"), "circle-stroke-width": 2,
      // Bigger for more plots, so the busy streets stand out from far away.
      "circle-radius": ["step", ["get", "point_count"], 14, 10, 17, 100, 21, 1000, 26],
    },
  });
  map.addLayer({
    id: CITY_POINTS, type: "circle", source: CITY_SOURCE, filter: ["!", ["has", "point_count"]],
    // Close up, the plots near the place looked at are drawn as outlines with their size, so the dots step back.
    paint: {
      "circle-color": token("plot"), "circle-radius": ["interpolate", ["linear"], ["zoom"], 14, 5, 18, 7], "circle-stroke-color": token("navy-900"), "circle-stroke-width": 2,
      "circle-opacity": CLOSE_FADE, "circle-stroke-opacity": CLOSE_FADE,
    },
  });
}

export function showLandUse(map: MapLibreMap, visible: boolean): void {
  if (!map.getCanvasContainer().isConnected) return;
  for (const id of [LAND_FILL, LAND_LINE]) map.setLayoutProperty(id, "visibility", visible ? "visible" : "none");
}

export function drawCityPlots(map: MapLibreMap, points: GeoJSON.FeatureCollection): void {
  map.getSource<GeoJSONSource>(CITY_SOURCE)?.setData(points);
}

/** Zooms in until a group of plots splits into smaller groups or single plots. */
export async function openCluster(map: MapLibreMap, clusterId: number, center: [number, number]): Promise<void> {
  const source = map.getSource<GeoJSONSource>(CITY_SOURCE);
  if (!source) return;
  const zoom = await source.getClusterExpansionZoom(clusterId);
  map.easeTo({ center, zoom: Math.max(zoom, map.getZoom() + 1) });
}

/** Outlines the place searched for, or clears it. */
export function drawPlace(map: MapLibreMap, place: CityPlace | null): void {
  map.getSource<GeoJSONSource>(PLACE_SOURCE)?.setData({
    type: "FeatureCollection",
    features: place ? [{ type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: place.outlines.map((ring) => [[...ring, ring[0]]]) } }] : [],
  });
}
