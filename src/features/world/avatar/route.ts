import type { House, TestResult, Vec3 } from "@/core/contracts";
import { OUTSIDE, containsPoint, routeWaypoints } from "@/core/geometry";
import type { AvatarKind } from "./avatarAssets";

/** Who walks, and where: a guest along a test's route, or a family member from the gate to the lounge. */
export interface AvatarRoute { kind: AvatarKind; path: Vec3[]; label: string }

export function avatarRoute(house: House, test: TestResult | null): AvatarRoute | null {
  const testPath = test?.evidence.path;
  if (testPath && testPath.length > 1) return { kind: "man-2", path: testPath, label: "Your guest" };
  const lounge = house.rooms.find((r) => r.type === "lounge" && r.floor === 0) ?? house.rooms.find((r) => r.floor === 0);
  const path = lounge && routeWaypoints(house, OUTSIDE, lounge.id);
  return path ? { kind: "woman", path, label: "You" } : null;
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
