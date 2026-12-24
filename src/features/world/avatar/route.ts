import type { House, TestResult, Vec3 } from "@/core/contracts";
import { OUTSIDE, containsPoint, routeWaypoints } from "@/core/geometry";
import type { AvatarKind } from "./avatarAssets";

/** Who walks, and where: a guest along a test's route, or a family member giving a tour of the whole house. */
export interface AvatarRoute { kind: AvatarKind; path: Vec3[]; label: string }

export function avatarRoute(house: House, test: TestResult | null): AvatarRoute | null {
  const testPath = test?.evidence.path;
  if (testPath && testPath.length > 1) return { kind: "man-2", path: testPath, label: "Your guest" };
  const path = tourPath(house);
  return path ? { kind: "woman", path, label: "House tour" } : null;
}

/** Rooms you pass through rather than visit. */
const PASSAGES = new Set(["hall", "stairs", "yard"]);

/**
 * A walk through every room of the house: in from the gate, round the ground floor, then up the stair
 * to each floor in turn, always going on to the nearest room not yet seen.
 */
export function tourPath(house: House): Vec3[] | null {
  const centre = (id: string) => { const r = house.rooms.find((room) => room.id === id); return r ? [r.x + r.w / 2, r.y + r.d / 2, r.floor] : [0, 0, 0]; };
  const left = house.rooms.filter((r) => !PASSAGES.has(r.type)).map((r) => r.id);
  const path: Vec3[] = [];
  let here = OUTSIDE;
  let [x, y, floor] = [house.plot.width / 2, 0, 0];
  while (left.length) {
    // The nearest unseen room on the lowest floor still to visit.
    const lowest = Math.min(...left.map((id) => centre(id)[2]));
    const options = left.filter((id) => centre(id)[2] === lowest)
      .sort((a, b) => Math.hypot(centre(a)[0] - x, centre(a)[1] - y) + Math.abs(centre(a)[2] - floor) * 100 - (Math.hypot(centre(b)[0] - x, centre(b)[1] - y) + Math.abs(centre(b)[2] - floor) * 100));
    const next = options.find((id) => routeWaypoints(house, here, id));
    if (!next) break;
    const leg = routeWaypoints(house, here, next) ?? [];
    path.push(...(path.length ? leg.slice(1) : leg));
    left.splice(left.indexOf(next), 1);
    for (const id of options.filter((o) => !routeWaypoints(house, here, o))) left.splice(left.indexOf(id), 1);
    here = next;
    [x, y, floor] = centre(next);
  }
  return path.length > 1 ? path : null;
}

/** The room a point is in, on the storey its height belongs to. */
export function roomAt(house: House, [x, y, z]: Vec3): string | null {
  const floor = Math.max(0, Math.round(z / house.storeyHeight));
  return house.rooms.find((room) => room.floor === floor && containsPoint(room, [x, y]))?.id ?? null;
}

/** Cut the house just above the highest storey the walk reaches, so the camera can see down into it. */
export function routeCutHeight(house: House, route: AvatarRoute | null, cutAboveFloor: number): number | null {
  if (!route) return null;
  const top = Math.max(...route.path.map(([, , z]) => Math.round(z / house.storeyHeight)));
  return top * house.storeyHeight + cutAboveFloor;
}
