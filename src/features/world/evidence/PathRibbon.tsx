import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DoubleSide, type Mesh, MeshBasicMaterial } from "three";
import type { TestResult, Vec3 } from "@/core/contracts";
import { chevronTexture, ribbonGeometry } from "./ribbon";
import { statusColor } from "./statusColor";

/** Arrows drift along the route at about walking pace, in arrows per second. */
const FLOW_SPEED = 1.6;

/** The route a family test walked, drawn on the floor with arrows flowing along it. */
export function PathRibbon({ path, status }: { path: Vec3[]; status: TestResult["status"] }) {
  const geometry = useMemo(() => ribbonGeometry(path), [path]);
  const material = useMemo(() => new MeshBasicMaterial({
    map: chevronTexture(), color: statusColor(status), transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false,
  }), [status]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => { material.map?.dispose(); material.dispose(); }, [material]);
  const mesh = useRef<Mesh<typeof geometry, MeshBasicMaterial>>(null);
  useFrame((_, delta) => {
    const map = mesh.current?.material.map;
    if (map) map.offset.x -= delta * FLOW_SPEED;
  });
  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={2} />;
}
