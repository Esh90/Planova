import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, type InstancedMesh, MeshBasicMaterial, Object3D, type PointLight, SRGBColorSpace } from "three";
import type { House } from "@/core/contracts";
import type { LightState } from "../daylight/daylight";
import { LAMP_TINT } from "../materials/palette";
import { downlightPositions, lampPositions } from "../mesh/lightLayout";
import { gatePillars } from "../mesh/openingLayout";

/** Real lights are costly, so only the rooms nearest the camera get one. */
const LIVE_LAMPS = 3;
const LAMP_INTENSITY = 14;
const LAMP_RANGE = 9;
const DOWNLIGHT_RADIUS = 0.07;
/** Downlights glow brighter than white so they read as lights after tone mapping. */
const DOWNLIGHT_GLOW = 3;
/** After dark a warm pool of light falls on the porch from the gate lamps. */
const PORCH_LIGHT = { intensity: 10, range: 8, height: 2.2, from: 0.3 };

const lampColor = new Color().setRGB(...LAMP_TINT, SRGBColorSpace);

/**
 * Glowing ceiling downlights everywhere, up to three warm lights in the rooms closest to you, and a
 * porch light after dark. They brighten on their own as daylight fades.
 */
export function InteriorLights({ house, light }: { house: House; light: LightState }) {
  const downlights = useMemo(() => downlightPositions(house), [house]);
  const lamps = useMemo(() => lampPositions(house), [house]);
  const mesh = useRef<InstancedMesh>(null);
  const lights = useRef<(PointLight | null)[]>([]);
  const material = useMemo(() => new MeshBasicMaterial({ color: lampColor.clone().multiplyScalar(DOWNLIGHT_GLOW) }), []);

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => { material.color.copy(lampColor).multiplyScalar(DOWNLIGHT_GLOW * light.glow); }, [material, light.glow]);
  const porch = useMemo(() => {
    const pillars = gatePillars(house);
    if (pillars.length === 0) return null;
    const [a, b] = pillars;
    const mid = b ? [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2] : [a[0], a[2]];
    return [mid[0], PORCH_LIGHT.height, mid[1] - 1] as [number, number, number];
  }, [house]);
  useEffect(() => {
    if (!mesh.current) return;
    const dummy = new Object3D();
    downlights.forEach((position, i) => {
      dummy.position.set(...position);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [downlights]);

  useFrame(({ camera }) => {
    const nearest = lamps
      .map((position) => ({ position, distance: camera.position.distanceToSquared({ x: position[0], y: position[1], z: position[2] }) }))
      .sort((a, b) => a.distance - b.distance);
    lights.current.forEach((light, i) => {
      if (!light) return;
      const lamp = nearest[i];
      light.visible = Boolean(lamp);
      if (lamp) light.position.set(...lamp.position);
    });
  });

  return (
    <>
      <instancedMesh key={downlights.length} ref={mesh} args={[undefined, material, downlights.length]}>
        <circleGeometry args={[DOWNLIGHT_RADIUS, 16]} />
      </instancedMesh>
      {Array.from({ length: LIVE_LAMPS }, (_, i) => (
        <pointLight key={i} ref={(light) => { lights.current[i] = light; }} color={lampColor}
          intensity={LAMP_INTENSITY * light.lampIntensity} distance={LAMP_RANGE} decay={2} />
      ))}
      {porch && 1 - light.day > PORCH_LIGHT.from && (
        <pointLight position={porch} color={lampColor} intensity={PORCH_LIGHT.intensity * (1 - light.day)} distance={PORCH_LIGHT.range} decay={2} />
      )}
    </>
  );
}
