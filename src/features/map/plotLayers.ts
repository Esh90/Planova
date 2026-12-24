import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import type { Neighbour, Plot, Vec2 } from "@/core/contracts";
import { type LngLat, planToLngLat, plotCorners } from "./geo";
import { token } from "./mapStyle";

export const PLOT_FILL = "plot-fill";
export const NEIGHBOUR_FILL = "neighbour-fill";
export const SPOT_FILL = "spot-fill";
const SHADOWS = "shadows";
const SHADOW_THICKNESS = 0.05;
/** Shadows of houses that touch at a corner are drawn slightly larger, so no bright line shows between them. */
const SHADE_GROWTH = 1.02;

function grow(points: Vec2[]): Vec2[] {
  const x = points.reduce((sum, point) => sum + point[0], 0) / points.length, y = points.reduce((sum, point) => sum + point[1], 0) / points.length;
  return points.map((point) => [x + (point[0] - x) * SHADE_GROWTH, y + (point[1] - y) * SHADE_GROWTH]);
}

type Collection = GeoJSON.FeatureCollection;
const collection = (features: GeoJSON.Feature[] = []): Collection => ({ type: "FeatureCollection", features });

const polygon = (plot: Plot, points: Vec2[], properties: GeoJSON.GeoJsonProperties = {}): GeoJSON.Feature => {
  const ring: LngLat[] = [...points, points[0]].map((point) => planToLngLat(plot, point));
  return { type: "Feature", properties, geometry: { type: "Polygon", coordinates: [ring] } };
};

export function addPlotLayers(map: MapLibreMap): void {
  for (const id of ["neighbours", "plot", "road", SHADOWS, "spots"]) map.addSource(id, { type: "geojson", data: collection() });
  // Plots on offer: a light fill and outline, brighter for the one chosen.
  map.addLayer({ id: SPOT_FILL, type: "fill", source: "spots", paint: { "fill-color": token("plot"), "fill-opacity": ["case", ["get", "chosen"], 0, 0.22] } });
  map.addLayer({ id: "spot-line", type: "line", source: "spots", paint: { "line-color": token("plot"), "line-width": 1.6, "line-opacity": 0.9 } });
  map.addLayer({ id: NEIGHBOUR_FILL, type: "fill", source: "neighbours", paint: { "fill-color": token("sand-500"), "fill-opacity": ["case", ["get", "selected"], 0.28, 0.06] } });
  map.addLayer({
    id: "neighbour-line", type: "line", source: "neighbours", filter: ["!", ["get", "selected"]],
    paint: { "line-color": token("navy-50"), "line-width": 1.4, "line-opacity": 0.65, "line-dasharray": [3, 3] },
  });
  map.addLayer({ id: "neighbour-chosen", type: "line", source: "neighbours", filter: ["get", "selected"], paint: { "line-color": token("sand-100"), "line-width": 2.4 } });
  map.addLayer({ id: PLOT_FILL, type: "fill", source: "plot", paint: { "fill-color": ["case", ["get", "blocked"], token("problem"), token("plot")], "fill-opacity": 0.5 } });
  // Very thin blocks instead of flat shapes, because overlapping blocks don't darken each other.
  map.addLayer({ id: SHADOWS, type: "fill-extrusion", source: SHADOWS, paint: { "fill-extrusion-color": token("navy-800"), "fill-extrusion-height": SHADOW_THICKNESS, "fill-extrusion-opacity": 0.45 } });
  map.addLayer({ id: "plot-line", type: "line", source: "plot", layout: { "line-join": "round" }, paint: { "line-color": token("sand-50"), "line-width": 2.6 } });
  map.addLayer({ id: "road-line", type: "line", source: "road", layout: { "line-cap": "round" }, paint: { "line-color": token("plot"), "line-width": 8 } });
}

const setData = (map: MapLibreMap, id: string, data: Collection) => map.getSource<GeoJSONSource>(id)?.setData(data);

/** The plot, red when it stands on a building or a road. */
export function drawPlot(map: MapLibreMap, plot: Plot | null, blocked = false): void {
  setData(map, "plot", collection(plot ? [polygon(plot, plotCorners(plot), { blocked })] : []));
  setData(map, "road", collection(plot ? [{
    type: "Feature", properties: {},
    geometry: { type: "LineString", coordinates: [planToLngLat(plot, [0, 0]), planToLngLat(plot, [plot.width, 0])] },
  }] : []));
}

export function drawNeighbours(map: MapLibreMap, plot: Plot | null, neighbours: Neighbour[], selectedId: string | null): void {
  setData(map, "neighbours", collection(plot ? neighbours.map(({ id, footprint }) => polygon(plot, footprint, { id, selected: id === selectedId })) : []));
}

/** The plots on offer, as outlines on the ground. */
export function drawSpots(map: MapLibreMap, spots: { id: string; plot: Plot }[], chosenId: string | null): void {
  setData(map, "spots", collection(spots.map(({ id, plot }) => polygon(plot, plotCorners(plot), { id, chosen: id === chosenId }))));
}

/** The shade of the neighbours, only where it falls on the plot. The pictures already show the real shadows of the street. */
export function drawShade(map: MapLibreMap, plot: Plot | null, shade: Vec2[][]): void {
  setData(map, SHADOWS, collection(plot ? shade.map((shadow) => polygon(plot, grow(shadow))) : []));
}
