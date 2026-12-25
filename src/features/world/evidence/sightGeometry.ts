import { Quaternion, Vector3 } from "three";
import type { TestResult } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";

type Ray = NonNullable<TestResult["evidence"]["rays"]>[number];

/** Extra cone radius beyond the outermost ray, so the cone visibly contains every line. */
const CONE_MARGIN = 0.4;

export const rayToWorld = (ray: Ray): [Vector3, Vector3] =>
  [new Vector3(...planToWorld(ray.from)), new Vector3(...planToWorld(ray.to))];

/** A cone from the neighbour's window that holds every sight line: where it starts, points and how wide. */
export function viewCone(rays: Ray[]): { position: Vector3; quaternion: Quaternion; length: number; radius: number } | null {
  if (rays.length === 0) return null;
  const apex = new Vector3(...planToWorld(rays[0].from));
  const targets = rays.map((ray) => new Vector3(...planToWorld(ray.to)));
  const centre = targets.reduce((sum, t) => sum.add(t), new Vector3()).divideScalar(targets.length);
  const axis = centre.clone().sub(apex);
  const length = axis.length();
  if (length < 1e-6) return null;
  const direction = axis.clone().normalize();
  const radius = Math.max(...targets.map((t) => {
    const along = t.clone().sub(apex).dot(direction);
    return t.clone().sub(apex).sub(direction.clone().multiplyScalar(along)).length();
  })) + CONE_MARGIN;
  // three.js cones point their tip along +y; the tip must sit at the window, so turn -y onto the axis.
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), direction);
  return { position: apex.clone().add(axis.multiplyScalar(0.5)), quaternion, length, radius };
}

/** The eye stands just in front of the neighbour's window, so their own wall never hides the view. */
const EYE_FORWARD = 0.35;

/** Where to stand to see what the neighbour sees: at their window, looking at the middle of the rays. */
export function neighbourEye(rays: Ray[]): { eye: Vector3; target: Vector3 } | null {
  if (rays.length === 0) return null;
  const opening = new Vector3(...planToWorld(rays[0].from));
  const target = rays.map((ray) => new Vector3(...planToWorld(ray.to))).reduce((sum, t) => sum.add(t), new Vector3()).divideScalar(rays.length);
  const eye = opening.clone().add(target.clone().sub(opening).normalize().multiplyScalar(EYE_FORWARD));
  return { eye, target };
}
