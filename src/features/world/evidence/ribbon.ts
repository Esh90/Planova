import { BufferGeometry, CanvasTexture, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace } from "three";
import type { Vec3 } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";

/** Ribbon sizes in metres. */
export const RIBBON_WIDTH = 0.28;
/** The ribbon floats just above the floor so it never flickers into it. */
const RIBBON_LIFT = 0.03;
/** One arrow every this many metres along the path. */
export const ARROW_SPACING = 0.6;

/** A flat strip along a walking route. UV u is distance along the route in arrows, for moving chevrons. */
export function ribbonGeometry(path: Vec3[]): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let travelled = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 1e-6) continue;
    // Plan-space sideways direction, half a ribbon wide.
    const [sx, sy] = [(-(b[1] - a[1]) / length) * (RIBBON_WIDTH / 2), ((b[0] - a[0]) / length) * (RIBBON_WIDTH / 2)];
    const base = positions.length / 3;
    const corners: [Vec3, number, number][] = [
      [[a[0] - sx, a[1] - sy, a[2] + RIBBON_LIFT], travelled, 0],
      [[a[0] + sx, a[1] + sy, a[2] + RIBBON_LIFT], travelled, 1],
      [[b[0] + sx, b[1] + sy, b[2] + RIBBON_LIFT], travelled + length, 1],
      [[b[0] - sx, b[1] - sy, b[2] + RIBBON_LIFT], travelled + length, 0],
    ];
    for (const [corner, distance, side] of corners) {
      positions.push(...planToWorld(corner));
      uvs.push(distance / ARROW_SPACING, side);
    }
    indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
    travelled += length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** One white chevron pointing along +u, on a soft band. The material's colour tints it. */
export function chevronTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "rgba(255,255,255,1)";
    ctx.beginPath();
    ctx.moveTo(size * 0.25, size * 0.15);
    ctx.lineTo(size * 0.75, size * 0.5);
    ctx.lineTo(size * 0.25, size * 0.85);
    ctx.lineTo(size * 0.4, size * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
