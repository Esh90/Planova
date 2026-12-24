import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import type { Neighbour, Plot, Vec2 } from "@/core/contracts";
import { type LngLat, planToLngLat, plotCorners } from "./geo";
import { STOREY_HEIGHT, type Sun } from "./sun";

export const PLOT_FILL = "plot-fill";
export const NEIGHBOUR_BLOCKS = "neighbour-blocks";
const SHADOWS = "shadows";
const SHADOW_THICKNESS = 0.05;

type Collection = GeoJSON.FeatureCollection;
const collection = (features: GeoJSON.Feature[] = []): Collection => ({ type: "FeatureCollection", features });

/** Map paint can't use CSS classes, so brand colours are read from tokens.css. */
export const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

const polygon = (plot: Plot, points: Vec2[], properties: GeoJSON.GeoJsonProperties = {}): GeoJSON.Feature => {
  const ring: LngLat[] = [...points, points[0]].map((point) => planToLngLat(plot, point));
  return { type: "Feature", properties, geometry: { type: "Polygon", coordinates: [ring] } };
};

export function addPlotLayers(map: MapLibreMap): void {
  for (const id of ["plot", "road", SHADOWS, "neighbours"]) map.addSource(id, { type: "geojson", data: collection() });
  map.addLayer({ id: PLOT_FILL, type: "fill", source: "plot", paint: { "fill-color": token("sand-400"), "fill-opacity": 0.35 } });
  map.addLayer({ id: "plot-line", type: "line", source: "plot", paint: { "line-color": token("sand-400"), "line-width": 3 } });
  map.addLayer({
    id: "road-line", type: "line", source: "road", layout: { "line-cap": "round" },
    paint: { "line-color": token("sand-500"), "line-width": 8 },
  });
  // Very thin blocks instead of flat shapes, because overlapping blocks don't darken each other.
  map.addLayer({ id: SHADOWS, type: "fill-extrusion", source: SHADOWS, paint: { "fill-extrusion-color": token("navy-900"), "fill-extrusion-height": SHADOW_THICKNESS, "fill-extrusion-opacity": 0.6 } });
  map.addLayer({
    id: NEIGHBOUR_BLOCKS, type: "fill-extrusion", source: "neighbours",
    paint: {
      "fill-extrusion-color": ["case", ["get", "selected"], token("sand-500"), token("sand-50")],
      "fill-extrusion-height": ["get", "height"], "fill-extrusion-opacity": 0.92,
    },
  });
}

const setData = (map: MapLibreMap, id: string, data: Collection) => map.getSource<GeoJSONSource>(id)?.setData(data);

export function drawPlot(map: MapLibreMap, plot: Plot | null): void {
  setData(map, "plot", collection(plot ? [polygon(plot, plotCorners(plot))] : []));
  setData(map, "road", collection(plot ? [{
    type: "Feature", properties: {},
    geometry: { type: "LineString", coordinates: [planToLngLat(plot, [0, 0]), planToLngLat(plot, [plot.width, 0])] },
  }] : []));
}

export function drawNeighbours(map: MapLibreMap, plot: Plot | null, neighbours: Neighbour[], selectedId: string | null): void {
  setData(map, "neighbours", collection(plot ? neighbours.map(({ id, footprint, floors }) =>
    polygon(plot, footprint, { id, height: floors * STOREY_HEIGHT, selected: id === selectedId })) : []));
}

const OVERHEAD = 90;

/** Lays the shadows on the ground and lights the buildings from where the sun is. */
export function drawSun(map: MapLibreMap, plot: Plot | null, shadows: Vec2[][], sun: Sun | null): void {
  setData(map, SHADOWS, collection(plot ? shadows.map((shadow) => polygon(plot, shadow)) : []));
  if (sun) map.setLight({ anchor: "map", position: [1.5, sun.azimuth, Math.min(OVERHEAD, OVERHEAD - sun.altitude)], color: token("sand-100"), intensity: 0.28 });
}
