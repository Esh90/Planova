import type { House, TestResult } from "@/core/contracts";
import { planToWorld, rectCenter } from "@/core/geometry";
import type { OrbitFocus } from "../controls/OrbitRig";

/** A steep view from the street side, close enough to read the rooms. */
const VIEW_FROM: [number, number, number] = [1.5, -7, 12];

/** Where the orbit camera should look to show a test's route and rooms, or null if it has none. */
export function evidenceFocus(house: House, test: TestResult | null): OrbitFocus | null {
  if (!test) return null;
  const { path, roomIds } = test.evidence;
  const points: [number, number, number][] = [
    ...(path ?? []),
    ...house.rooms.filter((r) => roomIds?.includes(r.id)).map((r): [number, number, number] => [...rectCenter(r), r.floor * house.storeyHeight]),
  ];
  if (points.length === 0) return null;
  const [x, y, z] = [0, 1, 2].map((i) => points.reduce((sum, p) => sum + p[i], 0) / points.length);
  return {
    key: `${test.testId}:${test.status}:${points.length}:${x.toFixed(2)},${y.toFixed(2)}`,
    target: planToWorld([x, y, z]),
    position: planToWorld([x + VIEW_FROM[0], y + VIEW_FROM[1], z + VIEW_FROM[2]]),
  };
}

/** The sample plot is 13.7 m deep; bigger plots step the camera back in proportion. */
const SAMPLE_DEPTH = 13.7;

/** A steep view over the whole house, looking down into one storey, for tools that paint or people its rooms. */
export function houseFocus(house: House, floor: number, key: string): OrbitFocus {
  const { width, depth } = house.plot;
  const scale = Math.max(1, Math.max(width, depth) / SAMPLE_DEPTH);
  const [x, y, z] = [width / 2, depth / 2, floor * house.storeyHeight];
  return {
    key: `${key}:${floor}`,
    target: planToWorld([x, y, z]),
    position: planToWorld([x + VIEW_FROM[0] * scale, y + VIEW_FROM[1] * scale, z + VIEW_FROM[2] * scale]),
  };
}
