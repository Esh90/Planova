import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, type InstancedMesh, MathUtils, MeshBasicMaterial, Object3D, type PointLight, SRGBColorSpace } from "three";
import type { House } from "@/core/contracts";
import type { LightState } from "../daylight/daylight";
import { LAMP_TINT } from "../materials/palette";
import { downlightPositions, lampPositions } from "../mesh/lightLayout";
import { gatePillars } from "../mesh/openingLayout";
import { usePresence } from "../smart/presence";
import { useLitRooms } from "../smart/useLitRooms";

/** Real lights are costly, so only the rooms nearest the camera get one. */
const LIVE_LAMPS = 3;
const LAMP_INTENSITY = 14;
/**
 * Room lamps cast no shadows, so their light must fade out at the room's own walls; otherwise it
 * shines through them onto the trees and the street. Reach is half the room's diagonal plus a margin.
 */
const LAMP_REACH_MARGIN = 0.6;
/**
 * A lamp is as bright as a room this size needs; smaller rooms get a dimmer one, so a narrow
 * kitchen is not blown out, within these limits.
 */
const LAMP_ROOM_AREA = 14;
const LAMP_SCALE = { min: 0.3, max: 1.3 };
const DOWNLIGHT_RADIUS = 0.07;
/** Downlights glow brighter than white so they read as lights after tone mapping. */
const DOWNLIGHT_GLOW = 3;
/**
 * After dark a warm pool of light falls on the porch from a downlight under the canopy. It points
 * straight down in a cone, so it lights the floor and walls but never the tree canopies above it.
 */
const PORCH_LIGHT = { intensity: 10, range: 6, height: 2.2, from: 0.3, coneDeg: 55, penumbra: 0.6 };

const lampColor = new Color().setRGB(...LAMP_TINT, SRGBColorSpace);
const white = new Color(1, 1, 1);

/**
 * Glowing ceiling downlights, up to three warm lights in the nearest lit rooms, and a porch light
 * after dark. Looking from above every room is lit; walking the house at night, each room's lights
 * come on as you step into it.
 */
export function InteriorLights({ house, light }: { house: House; light: LightState }) {
  const downlights = useMemo(() => downlightPositions(house), [house]);
  const lamps = useMemo(() => lampPositions(house).map((lamp) => {
    const room = house.rooms.find((r) => r.id === lamp.roomId);
    const area = room ? room.w * room.d : LAMP_ROOM_AREA;
    const scale = Math.min(LAMP_SCALE.max, Math.max(LAMP_SCALE.min, area / LAMP_ROOM_AREA));
    return { ...lamp, scale, reach: room ? Math.hypot(room.w, room.d) / 2 + LAMP_REACH_MARGIN : LAMP_REACH_MARGIN };
  }), [house]);
  const presenceRef = usePresence();
  const litRef = useLitRooms(house, presenceRef);
  const mesh = useRef<InstancedMesh>(null);
  // The spot aims at this point on the porch floor; it has to be in the scene for its position to count.
  const porchTarget = useMemo(() => new Object3D(), []);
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
    downlights.forEach(({ position }, i) => {
      dummy.position.set(...position);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      mesh.current?.setMatrixAt(i, dummy.matrix);
      mesh.current?.setColorAt(i, white);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [downlights]);

  useFrame(({ camera }) => {
    const lit = litRef.current;
    const instanced = mesh.current;
    if (instanced) {
      const shade = new Color();
      downlights.forEach(({ roomId }, i) => instanced.setColorAt(i, shade.setScalar(lit.level(roomId))));
      if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    }
    const nearest = lamps
      .filter(({ roomId }) => lit.level(roomId) > 0.05)
      .map((lamp) => ({ lamp, distance: camera.position.distanceToSquared({ x: lamp.position[0], y: lamp.position[1], z: lamp.position[2] }) }))
      .sort((a, b) => a.distance - b.distance);
    lights.current.forEach((pointLight, i) => {
      if (!pointLight) return;
      const entry = nearest[i];
      pointLight.visible = Boolean(entry);
      if (!entry) return;
      pointLight.position.set(...entry.lamp.position);
      pointLight.distance = entry.lamp.reach;
      pointLight.intensity = LAMP_INTENSITY * light.lampIntensity * entry.lamp.scale * lit.level(entry.lamp.roomId);
    });
  });

  return (
    <>
      <instancedMesh key={downlights.length} ref={mesh} args={[undefined, material, downlights.length]}>
        <circleGeometry args={[DOWNLIGHT_RADIUS, 16]} />
      </instancedMesh>
      {Array.from({ length: LIVE_LAMPS }, (_, i) => (
        <pointLight key={i} ref={(pointLight) => { lights.current[i] = pointLight; }} color={lampColor}
          intensity={LAMP_INTENSITY * light.lampIntensity} decay={2} />
      ))}
      {porch && 1 - light.day > PORCH_LIGHT.from && (
        <>
          <primitive object={porchTarget} position={[porch[0], 0, porch[2]]} />
          <spotLight position={porch} target={porchTarget} color={lampColor} intensity={PORCH_LIGHT.intensity * (1 - light.day)}
            distance={PORCH_LIGHT.range} decay={2} angle={MathUtils.degToRad(PORCH_LIGHT.coneDeg)} penumbra={PORCH_LIGHT.penumbra} />
        </>
      )}
    </>
  );
}
