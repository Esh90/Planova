import type { House, Neighbour, Room, TestResult, Vec3 } from "@/core/contracts";
import { classNames } from "@/ui";
import { backToFront, type Box, type Tone, wallBoxes } from "./boxes";
import styles from "./Cutaway.module.css";
import { FURNITURE } from "./furniture";

/** Seen from the front left corner, turned 45° and looking down at 55°. */
const TURN = Math.SQRT1_2;
const DOWN = TURN * Math.sin((55 * Math.PI) / 180);
const UP = Math.cos((55 * Math.PI) / 180);
const VIEW = [-10.2, -13.6, 16.1, 14.5].join(" ");
const SLAB = 0.35;
const STOREY = 3.2;
const LABELLED = new Set<Room["type"]>(["guestLounge", "washroom", "bedroom"]);

const project = ([x, y, z]: Vec3): Vec3 => [(x - y) * TURN, -(x + y) * DOWN - z * UP, 0];
const points = (corners: Vec3[]) => corners.map((corner) => project(corner).slice(0, 2).map((n) => n.toFixed(2)).join(",")).join(" ");

/** Top, left side and right side. The light comes from the left. */
const SHADES: Record<Tone, [string, string, string]> = {
  wall: ["fill-white", "fill-sand-100", "fill-sand-200"],
  glass: ["fill-navy-50", "fill-navy-100", "fill-navy-300"],
  wood: ["fill-sand-300", "fill-sand-500", "fill-sand-700"],
  fabric: ["fill-navy-100", "fill-navy-300", "fill-navy-400"],
  white: ["fill-white", "fill-navy-50", "fill-navy-100"],
  slab: ["fill-sand-100", "fill-sand-300", "fill-sand-500"],
  neighbour: ["fill-navy-400", "fill-navy-700", "fill-navy-900"],
};

const FLOORS: Record<Room["privacy"], string> = { public: "fill-sand-200", family: "fill-sand-50", private: "fill-navy-50" };

function Solid({ box: { x: [x0, x1], y: [y0, y1], z: [z0, z1], tone } }: { box: Box }) {
  const [top, left, right] = SHADES[tone];
  return (
    <>
      <polygon className={left} points={points([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]])} />
      <polygon className={right} points={points([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]])} />
      <polygon className={top} points={points([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]])} />
    </>
  );
}

function blockOf({ footprint, floors }: Neighbour): Box {
  const xs = footprint.map(([x]) => x), ys = footprint.map(([, y]) => y);
  return { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)], z: [-SLAB, floors * STOREY], tone: "neighbour" };
}

/** The house as an architect's cutaway model, drawn from the same data as the floor plan and the tests. */
export function Cutaway({ house, neighbours, test, label }: { house: House; neighbours: Neighbour[]; test: TestResult; label: string }) {
  const { width, depth } = house.plot;
  const failed = test.status === "fail";
  const tone = failed ? { line: "stroke-problem", dot: "fill-problem", floor: "fill-problem/25" } : { line: "stroke-fixed", dot: "fill-fixed", floor: "fill-fixed/20" };
  const route = test.evidence.path ?? [];
  const start = route[0] && project(route[0]), end = route.length > 1 ? project(route[route.length - 1]) : null;
  const rooms = house.rooms.filter(({ floor }) => floor === 0);
  // Houses on the near side would hide the model.
  const beyond = neighbours.map(blockOf).filter(({ x, y }) => x[0] >= width || y[0] >= depth);
  return (
    <svg viewBox={VIEW} role="img" aria-label={label} className="block w-full overflow-visible">
      <g className="opacity-60">{backToFront(beyond).map((box, index) => <Solid key={index} box={box} />)}</g>
      <polygon className="fill-navy-900/40" points={points([[-0.9, -0.5, -SLAB], [width, -0.5, -SLAB], [width, depth, -SLAB], [-0.9, depth, -SLAB]])} />
      <Solid box={{ x: [0, width], y: [0, depth], z: [-SLAB, 0], tone: "slab" }} />
      {rooms.map(({ id, x, y, w, d, type, privacy }) => (
        <polygon key={id} points={points([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]])}
          className={type === "porch" || type === "yard" ? "fill-sand-100" : FLOORS[privacy]} />
      ))}
      {rooms.filter(({ id }) => test.evidence.roomIds?.includes(id)).map(({ id, x, y, w, d }) => (
        <polygon key={id} className={tone.floor} points={points([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]])} />
      ))}
      {backToFront([...wallBoxes(house), ...FURNITURE]).map((box, index) => <Solid key={index} box={box} />)}
      <polyline points={points(route)} fill="none" strokeWidth={0.34} strokeLinejoin="round" strokeLinecap="round" pathLength={1} className={classNames("stroke-white", styles.route)} />
      <polyline points={points(route)} fill="none" strokeWidth={0.17} strokeLinejoin="round" strokeLinecap="round" pathLength={1} className={classNames(tone.line, styles.route)} />
      {start && <circle cx={start[0]} cy={start[1]} r={0.24} strokeWidth={0.1} className={classNames(tone.dot, "stroke-white")} />}
      {end && <circle cx={end[0]} cy={end[1]} r={0.24} strokeWidth={0.1} className={classNames("fill-white", tone.line, styles.arrive)} />}
      {rooms.filter(({ type }) => LABELLED.has(type)).map(({ id, label: name, x, y, w, d }) => {
        const [cx, cy] = project([x + w / 2, y + d / 2, 0.9]);
        return (
          <text key={id} x={cx} y={cy} textAnchor="middle" fontSize={0.44} fontWeight={600} paintOrder="stroke" strokeWidth={0.16} strokeLinejoin="round"
            className="fill-navy-900 stroke-white">{name}</text>
        );
      })}
    </svg>
  );
}
