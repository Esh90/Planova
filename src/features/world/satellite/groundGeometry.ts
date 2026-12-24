import { type BufferGeometry, Float32BufferAttribute } from "three";
import type { Plot } from "@/core/contracts";
import { worldToPlan } from "@/core/geometry";
import { QuadBuffer, planBox } from "../mesh/quadBuffer";
import { globalPixel, metresPerPixel, planToEastNorth } from "./tileMath";
import type { Satellite } from "./useSatellite";

/** A flat square of ground centred on the plot. UVs are in metres unless satellite imagery is given. */
export function groundGeometry(plot: Plot, size: number, level: number, satellite: Satellite | null): BufferGeometry {
  const buffer = new QuadBuffer();
  const half = size / 2;
  const [cx, cy] = [plot.width / 2, plot.depth / 2];
  const [min, max] = planBox(cx - half, cy - half, cx + half, cy + half, level, level);
  buffer.addBox(min, max, (face) => face === "+y");
  const geometry = buffer.toGeometry();
  if (!satellite) return geometry;

  // Each corner's UV is where that spot falls in the imagery, so the photo lines up with the plan.
  const [px, py] = globalPixel(plot.center.lat, plot.center.lng, satellite.zoom);
  const mpp = metresPerPixel(plot.center.lat, satellite.zoom);
  const positions = geometry.getAttribute("position");
  const uvs: number[] = [];
  for (let i = 0; i < positions.count; i++) {
    const [x, y] = worldToPlan([positions.getX(i), positions.getY(i), positions.getZ(i)]);
    const [east, north] = planToEastNorth(plot, [x, y]);
    const u = (px + east / mpp - satellite.origin[0]) / satellite.size;
    const v = 1 - (py - north / mpp - satellite.origin[1]) / satellite.size;
    uvs.push(u, v);
  }
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  return geometry;
}
