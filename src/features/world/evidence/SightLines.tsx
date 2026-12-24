import { Line } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { DoubleSide, MeshBasicMaterial } from "three";
import type { TestResult } from "@/core/contracts";
import { rayToWorld, viewCone } from "./sightGeometry";
import { statusColor } from "./statusColor";

type Ray = NonNullable<TestResult["evidence"]["rays"]>[number];

const CONE_OPACITY = 0.14;
const LINE_WIDTH = 2.5;
const CONE_SEGMENTS = 32;

/** Lines of sight from a neighbour's window: solid where they reach in, dashed where a screen stops them. */
export function SightLines({ rays, status }: { rays: Ray[]; status: TestResult["status"] }) {
  const cone = useMemo(() => viewCone(rays), [rays]);
  const coneMaterial = useMemo(() => new MeshBasicMaterial({
    color: statusColor(status), transparent: true, opacity: CONE_OPACITY, depthWrite: false, side: DoubleSide, toneMapped: false,
  }), [status]);
  useEffect(() => () => coneMaterial.dispose(), [coneMaterial]);
  const seen = statusColor("fail");
  const blocked = statusColor("pass");

  return (
    <>
      {rays.map((ray, i) => (
        <Line key={i} points={rayToWorld(ray)} color={ray.blocked ? blocked : seen} lineWidth={LINE_WIDTH}
          dashed={ray.blocked} dashSize={0.3} gapSize={0.2} />
      ))}
      {cone && (
        <mesh position={cone.position} quaternion={cone.quaternion} material={coneMaterial} renderOrder={1}>
          <coneGeometry args={[cone.radius, cone.length, CONE_SEGMENTS, 1, true]} />
        </mesh>
      )}
    </>
  );
}
