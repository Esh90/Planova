import type { House, Vec3 } from "@/core/contracts";
import { type Collider, HEAD_HEIGHT, STEP_HEIGHT, WALKER_RADIUS } from "./collision";
import { containsPoint } from "./rect";
import { stairPosition } from "./stairs";

/** Grid cell size in metres: fine enough that a 0.75 m doorway stays open around a walker. */
const CELL = 0.08;
/** Planning keeps slightly further from obstacles than the walker's own radius, so it never scrapes. */
const CLEARANCE = WALKER_RADIUS + 0.02;
/** How far around the plot routes may go: the street in front, a little at the sides and back. */
const MARGIN = { side: 3, front: 4, back: 1 };
const SAME_LEVEL = 0.05;

interface Grid { x0: number; y0: number; cols: number; rows: number; blocked: Uint8Array }

function buildGrid(house: House, colliders: Collider[], level: number): Grid {
  const x0 = -MARGIN.side, y0 = -MARGIN.front;
  const cols = Math.ceil((house.plot.width + MARGIN.side * 2) / CELL);
  const rows = Math.ceil((house.plot.depth + MARGIN.front + MARGIN.back) / CELL);
  const blocked = new Uint8Array(cols * rows);
  // Every flight shares one footprint, so on every floor it is something to walk round.
  const stair = house.rooms.some((room) => room.floor > 0) ? stairPosition(house) : null;
  const obstacles = colliders.filter((c) => c.bottom < level + HEAD_HEIGHT && c.top > level + STEP_HEIGHT);
  // The stair only works as a ramp between floors; on either floor it is something to walk round.
  if (stair) obstacles.push({ x0: stair.x, y0: stair.y, x1: stair.x + stair.w, y1: stair.y + stair.d, bottom: level, top: level + 1 });
  for (const c of obstacles) {
    const [ca, cb] = [Math.max(0, Math.floor((c.x0 - CLEARANCE - x0) / CELL)), Math.min(cols - 1, Math.ceil((c.x1 + CLEARANCE - x0) / CELL))];
    const [ra, rb] = [Math.max(0, Math.floor((c.y0 - CLEARANCE - y0) / CELL)), Math.min(rows - 1, Math.ceil((c.y1 + CLEARANCE - y0) / CELL))];
    for (let r = ra; r <= rb; r++) {
      for (let col = ca; col <= cb; col++) {
        const [px, py] = [x0 + (col + 0.5) * CELL, y0 + (r + 0.5) * CELL];
        const dx = Math.max(c.x0 - px, 0, px - c.x1), dy = Math.max(c.y0 - py, 0, py - c.y1);
        if (Math.hypot(dx, dy) < CLEARANCE) blocked[r * cols + col] = 1;
      }
    }
  }
  return { x0, y0, cols, rows, blocked };
}

const cellOf = (g: Grid, x: number, y: number) => {
  const col = Math.min(g.cols - 1, Math.max(0, Math.floor((x - g.x0) / CELL)));
  const row = Math.min(g.rows - 1, Math.max(0, Math.floor((y - g.y0) / CELL)));
  return row * g.cols + col;
};
const centreOf = (g: Grid, cell: number): [number, number] => [g.x0 + ((cell % g.cols) + 0.5) * CELL, g.y0 + (Math.floor(cell / g.cols) + 0.5) * CELL];

/** The nearest open cell, for a start or goal that sits inside furniture or against a wall. */
function nearestOpen(g: Grid, start: number): number {
  if (!g.blocked[start]) return start;
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length > 0) {
    const cell = queue.shift()!;
    if (!g.blocked[cell]) return cell;
    for (const next of [cell - 1, cell + 1, cell - g.cols, cell + g.cols]) {
      if (next >= 0 && next < g.blocked.length && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return start;
}

/**
 * The open cell closest to `goal` that can be walked to from `start`, for a goal that sits on the far
 * side of furniture, such as beyond the foot of a bed pushed close to a wall. Only cells `allowed`
 * count, so the walk ends in the room it was going to, not the one behind the wall.
 */
function nearestReachable(g: Grid, start: number, goal: number, allowed: (x: number, y: number) => boolean): number {
  const [gx, gy] = [goal % g.cols, Math.floor(goal / g.cols)];
  const seen = new Uint8Array(g.blocked.length);
  seen[start] = 1;
  const queue = [start];
  let best = start, bestDistance = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    const distance = Math.hypot((cell % g.cols) - gx, Math.floor(cell / g.cols) - gy);
    if (distance < bestDistance && allowed(...centreOf(g, cell))) { best = cell; bestDistance = distance; }
    for (const next of [cell - 1, cell + 1, cell - g.cols, cell + g.cols]) {
      if (next >= 0 && next < g.blocked.length && !seen[next] && !g.blocked[next]) { seen[next] = 1; queue.push(next); }
    }
  }
  return best;
}

/** A* over open cells, eight ways, without cutting blocked corners. Null if there is no way. */
function search(g: Grid, start: number, goal: number): number[] | null {
  const cost = new Float64Array(g.blocked.length).fill(Infinity);
  const from = new Int32Array(g.blocked.length).fill(-1);
  const [gx, gy] = [goal % g.cols, Math.floor(goal / g.cols)];
  const guess = (cell: number) => {
    const dx = Math.abs((cell % g.cols) - gx), dy = Math.abs(Math.floor(cell / g.cols) - gy);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const heap: [number, number][] = [[guess(start), start]];
  cost[start] = 0;
  const push = (item: [number, number]) => {
    heap.push(item);
    for (let i = heap.length - 1; i > 0;) {
      const parent = (i - 1) >> 1;
      if (heap[parent][0] <= heap[i][0]) break;
      [heap[parent], heap[i]] = [heap[i], heap[parent]];
      i = parent;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      for (let i = 0; ;) {
        const [l, r] = [i * 2 + 1, i * 2 + 2];
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  while (heap.length > 0) {
    const [, cell] = pop();
    if (cell === goal) break;
    const [cx, cy] = [cell % g.cols, Math.floor(cell / g.cols)];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [nx, ny] = [cx + dx, cy + dy];
        if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= g.cols || ny >= g.rows) continue;
        const next = ny * g.cols + nx;
        if (g.blocked[next] || (dx && dy && (g.blocked[cy * g.cols + nx] || g.blocked[ny * g.cols + cx]))) continue;
        const step = cost[cell] + (dx && dy ? Math.SQRT2 : 1);
        if (step < cost[next]) {
          cost[next] = step;
          from[next] = cell;
          push([step + guess(next), next]);
        }
      }
    }
  }
  if (from[goal] === -1 && goal !== start) return null;
  const cells = [goal];
  while (cells[0] !== start) cells.unshift(from[cells[0]]);
  return cells;
}

/** True when a straight walk between two points crosses only open cells. */
function clearLine(g: Grid, [ax, ay]: [number, number], [bx, by]: [number, number]): boolean {
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL / 2));
  for (let i = 0; i <= steps; i++) {
    if (g.blocked[cellOf(g, ax + ((bx - ax) * i) / steps, ay + ((by - ay) * i) / steps)]) return false;
  }
  return true;
}

/** Keeps only the corners a walker must turn at. */
function simplify(g: Grid, points: [number, number][]): [number, number][] {
  const kept = [points[0]];
  let anchor = points[0];
  for (let j = 1; j < points.length - 1; j++) {
    // Walk forward until the next point can't be seen straight from the last corner.
    if (!clearLine(g, anchor, points[j + 1])) {
      kept.push(points[j]);
      anchor = points[j];
    }
  }
  kept.push(points[points.length - 1]);
  return kept;
}

/**
 * Turns a list of waypoints into a route that walks round walls and furniture. Steps that change
 * level, such as the stair, stay straight; everything else is planned on its floor's grid.
 */
export function planRoute(house: House, points: Vec3[], colliders: Collider[]): Vec3[] {
  const grids = new Map<number, Grid>();
  const gridAt = (level: number) => {
    const key = Math.round(level * 100);
    if (!grids.has(key)) grids.set(key, buildGrid(house, colliders, level));
    return grids.get(key)!;
  };
  const route: Vec3[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [route[route.length - 1], points[i]];
    if (Math.abs(a[2] - b[2]) > SAME_LEVEL) {
      route.push(b);
      continue;
    }
    const g = gridAt(b[2]);
    const from = nearestOpen(g, cellOf(g, a[0], a[1]));
    const to = nearestOpen(g, cellOf(g, b[0], b[1]));
    // When the open spot nearest the goal is cut off, walk to the closest spot that isn't.
    const room = house.rooms.find((r) => r.floor === Math.round(b[2] / house.storeyHeight) && containsPoint(r, [b[0], b[1]]));
    const inRoom = (x: number, y: number) => !room || containsPoint(room, [x, y]);
    const cells = search(g, from, to) ?? search(g, from, nearestReachable(g, from, to, inRoom));
    if (!cells) {
      route.push(b);
      continue;
    }
    const corners = simplify(g, [[a[0], a[1]], ...cells.map((cell) => centreOf(g, cell))]);
    route.push(...corners.slice(1).map(([x, y]): Vec3 => [x, y, b[2]]));
  }
  return route;
}
