import type { House, TestResult, Vec2, Vec3 } from "@/core/contracts";
import { CAR_GAP, CAR_SIZES } from "@/core/family-tests/constants";
import { type LngLat, planToLngLat, plotCorners } from "@/features/map/geo";
import { cornersOf, wallsOf } from "./walls";

export type LineTone = "problem" | "fixed" | "quiet";
type Shapes = GeoJSON.FeatureCollection;
export interface MapLabel { at: LngLat; text: string; tone: "plain" | "problem" }

/** Everything drawn on the ground for one view. Plain data, so the server can prepare it. */
export interface GroundDrawing { plot: Shapes; walls: Shapes; rooms: Shapes; car: Shapes; lines: Shapes; labels: MapLabel[] }

const collect = (features: GeoJSON.Feature[]): Shapes => ({ type: "FeatureCollection", features });
export const NOTHING: GroundDrawing = { plot: collect([]), walls: collect([]), rooms: collect([]), car: collect([]), lines: collect([]), labels: [] };

function tools(house: House) {
  const place = ([x, y]: Vec2 | Vec3) => planToLngLat(house.plot, [x, y]);
  return {
    place,
    area: (corners: Vec2[], properties: GeoJSON.GeoJsonProperties = {}): GeoJSON.Feature => (
      { type: "Feature", properties, geometry: { type: "Polygon", coordinates: [[...corners, corners[0]].map(place)] } }),
    line: (points: (Vec2 | Vec3)[], tone: LineTone): GeoJSON.Feature => (
      { type: "Feature", properties: { tone }, geometry: { type: "LineString", coordinates: points.map(place) } }),
  };
}

export function drawPlotOnly(house: House): GroundDrawing {
  const { area, place } = tools(house);
  return {
    ...NOTHING, plot: collect([area(plotCorners(house.plot))]),
    labels: [{ at: place([house.plot.width / 2, house.plot.depth]), text: "The plot", tone: "plain" }],
  };
}

/** The floor plan at its true size on the plot, with the evidence of one test. */
export function drawFinding(house: House, { evidence, status }: TestResult): GroundDrawing {
  const { area, line, place } = tools(house);
  const tone: LineTone = status === "fail" ? "problem" : "fixed";
  const flagged = house.rooms.filter(({ id, floor }) => floor === 0 && evidence.roomIds?.includes(id));
  const window = evidence.rays?.[0]?.from;
  return {
    ...drawPlotOnly(house),
    walls: collect(wallsOf(house).map((wall) => area(cornersOf(wall), { window: wall.window }))),
    rooms: collect(flagged.map(({ x, y, w, d }) => area(cornersOf({ x: [x, x + w], y: [y, y + d] }), { tone }))),
    lines: collect([
      ...(evidence.rays ?? []).map(({ from, to, blocked }) => line([from, to], blocked || tone === "fixed" ? "quiet" : "problem")),
      ...(evidence.path?.length ? [line(evidence.path, tone)] : []),
    ]),
    labels: [
      ...flagged.map(({ label, x, y, w, d }): MapLabel => ({ at: place([x + w / 2, y + d * 0.72]), text: label, tone: "plain" })),
      ...(evidence.path?.length ? [{ at: place([evidence.path[0][0], evidence.path[0][1] - 1.5]), text: "Guest lounge", tone: "plain" } as const] : []),
      ...(window ? [{ at: place(window), text: "Their window", tone: "plain" } as const] : []),
    ],
  };
}

/** The porch with a typical sedan parked nose-in, to scale. */
export function drawCar(house: House, test: TestResult): GroundDrawing {
  const base = drawFinding(house, test);
  const porch = house.rooms.find(({ type }) => type === "porch");
  if (!porch || !test.measured) return base;
  const { area, line, place } = tools(house);
  const { length, width } = CAR_SIZES.sedan;
  const wall = porch.y + porch.d, left = 1.1, nose = wall - CAR_GAP;
  const need = wall - (test.measured.target ?? porch.d);
  const measure = 5;
  return {
    ...base,
    car: collect([area([[left, nose - length], [left + width, nose - length], [left + width, nose], [left, nose]])]),
    lines: collect([line([[measure, wall], [measure, need]], "problem"), line([[measure - 0.4, need], [measure + 0.4, need]], "problem")]),
    labels: [{ at: place([left + width / 2, nose - length / 2]), text: `Sedan, ${length} m`, tone: "plain" }, { at: place([measure, need - 0.7]), text: `Needs ${test.measured.target?.toFixed(1)} m`, tone: "problem" }],
  };
}
