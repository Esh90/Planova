import assert from "node:assert/strict";
import { it } from "node:test";
import type { Plot, Vec2 } from "@/core/contracts";
import { planToLngLat } from "./geo";
import { layoutSpot, readGeoJson, readKml } from "./layoutImport";

const origin: Plot = { center: { lat: 33.65, lng: 73.0 }, width: 0, depth: 0, bearingDeg: 0 };
const corners = (x: number, y: number, w: number, d: number) => ([[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]] as Vec2[]).map((p) => planToLngLat(origin, p));

it("reads plots and their numbers from GeoJSON and KML", () => {
  const geojson = JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", properties: { plot_no: "12-B" }, geometry: { type: "Polygon", coordinates: [corners(0, 0, 10, 20)] } }] });
  const [plot] = readGeoJson(geojson);
  assert.equal(plot.number, "12-B");
  assert.equal(plot.outline.length, 4);
  const kml = `<kml><Placemark><name>Plot 7</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${corners(0, 0, 10, 20).map(([x, y]) => `${x},${y},0`).join(" ")}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></kml>`;
  assert.equal(readKml(kml)[0].number, "Plot 7");
});

it("turns an official plot into its exact size, facing the road along its front", () => {
  const road = { name: "Street 1", line: [planToLngLat(origin, [-20, -4]), planToLngLat(origin, [30, -4])] };
  const spot = layoutSpot({ number: "5", outline: corners(0, 0, 10, 20).slice(0, -1) }, 0, [road]);
  assert.ok(Math.abs(spot.plot.width - 10) < 0.05 && Math.abs(spot.plot.depth - 20) < 0.05, `${spot.plot.width} x ${spot.plot.depth}`);
  assert.ok(spot.plot.bearingDeg < 1 || spot.plot.bearingDeg > 359, `faces ${spot.plot.bearingDeg}`);
});
