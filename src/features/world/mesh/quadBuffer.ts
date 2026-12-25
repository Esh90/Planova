import { BufferGeometry, Float32BufferAttribute } from "three";
import { planToWorld } from "@/core/geometry";

type V3 = readonly [number, number, number];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export type BoxFace = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";

/**
 * Collects flat quads into one geometry, so a whole house costs a few draw calls.
 * UVs are in metres along each face, so textures keep their real-world size.
 */
export class QuadBuffer {
  private positions: number[] = [];
  private normals: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];

  /** A rectangle from `origin` along `u` and `v`. It faces along u × v. */
  addRect(origin: V3, u: V3, v: V3): void {
    const normal = unit(cross(u, v));
    const [tu, tv] = [unit(u), unit(v)];
    const base = this.positions.length / 3;
    for (const corner of [origin, add(origin, u), add(add(origin, u), v), add(origin, v)]) {
      this.positions.push(...corner);
      this.normals.push(...normal);
      this.uvs.push(dot(corner, tu), dot(corner, tv));
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /** A triangle facing along (b - a) × (c - a), or always upwards when `faceUp` is set. */
  addTriangle(a: V3, b: V3, c: V3, faceUp = false): void {
    let normal = unit(cross(sub(b, a), sub(c, a)));
    let corners = [a, b, c];
    if (faceUp && normal[1] < 0) {
      corners = [a, c, b];
      normal = [-normal[0], -normal[1], -normal[2]];
    }
    const base = this.positions.length / 3;
    for (const corner of corners) {
      this.positions.push(...corner);
      this.normals.push(...normal);
      this.uvs.push(corner[0], corner[2]);
    }
    this.indices.push(base, base + 1, base + 2);
  }

  /** The faces of a box between two corners. `pick` chooses which faces go in this buffer. */
  addBox(min: V3, max: V3, pick: (face: BoxFace) => boolean = () => true): void {
    const [dx, dy, dz] = sub(max, min);
    const [x0, y0, z0] = min;
    const [x1, y1, z1] = max;
    const faces: [BoxFace, V3, V3, V3][] = [
      ["+x", [x1, y0, z1], [0, 0, -dz], [0, dy, 0]],
      ["-x", [x0, y0, z0], [0, 0, dz], [0, dy, 0]],
      ["+y", [x0, y1, z1], [dx, 0, 0], [0, 0, -dz]],
      ["-y", [x0, y0, z0], [dx, 0, 0], [0, 0, dz]],
      ["+z", [x0, y0, z1], [dx, 0, 0], [0, dy, 0]],
      ["-z", [x1, y0, z0], [-dx, 0, 0], [0, dy, 0]],
    ];
    for (const [face, origin, u, v] of faces) if (pick(face)) this.addRect(origin, u, v);
  }

  get isEmpty(): boolean {
    return this.indices.length === 0;
  }

  toGeometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** World-space min and max corners of a plan rectangle raised between two heights. */
export function planBox(x0: number, y0: number, x1: number, y1: number, bottom: number, top: number): [V3, V3] {
  const a = planToWorld([x0, y0, bottom]);
  const b = planToWorld([x1, y1, top]);
  return [
    [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])],
    [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])],
  ];
}
