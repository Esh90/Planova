import { type BufferGeometry, Float32BufferAttribute } from "three";
import type { Plot } from "@/core/contracts";
import { worldToPlan } from "@/core/geometry";
import { QuadBuffer, planBox } from "../mesh/quadBuffer";
import { globalPixel, metresPerPixel, planToEastNorth } from "./tileMath";
import type { SatelliteLayer } from "./useSatellite";

/** Where a plan point falls in a satellite picture, as texture coordinates, so photos line up with the plan. */
export function satelliteUv(plot: Plot, layer: SatelliteLayer, [x, y]: readonly [number, number]): [number, number] {
  const [px, py] = globalPixel(plot.center.lat, plot.center.lng, layer.zoom);
  const mpp = metresPerPixel(plot.center.lat, layer.zoom);
  const [east, north] = planToEastNorth(plot, [x, y]);
  return [(px + east / mpp - layer.origin[0]) / layer.size, 1 - (py - north / mpp - layer.origin[1]) / layer.size];
}

/** A flat square of ground centred on the plot. UVs are in metres unless satellite imagery is given. */
export function groundGeometry(plot: Plot, size: number, level: number, satellite: SatelliteLayer | null): BufferGeometry {
  const buffer = new QuadBuffer();
  const half = size / 2;
  const [cx, cy] = [plot.width / 2, plot.depth / 2];
  const [min, max] = planBox(cx - half, cy - half, cx + half, cy + half, level, level);
  buffer.addBox(min, max, (face) => face === "+y");
  const geometry = buffer.toGeometry();
  if (!satellite) return geometry;

  // Each corner's UV is where that spot falls in the imagery, so the photo lines up with the plan.
  const positions = geometry.getAttribute("position");
  const uvs: number[] = [];
  for (let i = 0; i < positions.count; i++) {
    const [x, y] = worldToPlan([positions.getX(i), positions.getY(i), positions.getZ(i)]);
    uvs.push(...satelliteUv(plot, satellite, [x, y]));
  }
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  return geometry;
}
