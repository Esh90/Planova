import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import { Color, type InstancedMesh, MeshBasicMaterial, Object3D, SRGBColorSpace } from "three";
import type { House } from "@/core/contracts";
import { type SunlightMap, planToWorld, rectCenter } from "@/core/geometry";
import { SUN_RAMP, rampTint } from "../materials/palette";

/** Patches float just above floor finishes and rugs, and leave a hairline gap so the grid reads. */
const LIFT = 0.06;
const FILL = 0.9;
const OPACITY = 0.82;
const LABEL_LIFT = 0.9;

interface Props { house: House; map: SunlightMap; floor: number }

/** Hours of direct sun painted on the floors of one storey, with each room's average. */
export function SunHeatMap({ house, map, floor }: Props) {
  const samples = useMemo(() => map.samples.filter((s) => s.floor === floor), [map, floor]);
  const mesh = useRef<InstancedMesh>(null);
  const material = useMemo(() => new MeshBasicMaterial({ transparent: true, opacity: OPACITY, depthWrite: false, toneMapped: false }), []);
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    const dummy = new Object3D();
    const colour = new Color();
    const most = Math.max(1, map.daylightHours);
    samples.forEach((sample, i) => {
      dummy.position.set(...planToWorld([sample.x, sample.y, sample.floor * house.storeyHeight + LIFT]));
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
      instanced.setColorAt(i, colour.setRGB(...rampTint(SUN_RAMP, sample.hours / most), SRGBColorSpace));
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    instanced.computeBoundingSphere();
  }, [samples, map, house]);

  const rooms = house.rooms.filter((room) => room.floor === floor && map.rooms[room.id] !== undefined);
  return (
    <>
      <instancedMesh key={samples.length} ref={mesh} args={[undefined, material, samples.length]} renderOrder={2}>
        <planeGeometry args={[map.spacing * FILL, map.spacing * FILL]} />
      </instancedMesh>
      {rooms.map((room) => (
        <Html key={room.id} position={planToWorld([...rectCenter(room), floor * house.storeyHeight + LABEL_LIFT])} center zIndexRange={[20, 0]}>
          <div className="whitespace-nowrap rounded-md bg-navy-900/85 px-1.5 py-0.5 text-center text-[11px] leading-tight text-sand-50 shadow">
            <span className="font-semibold">{map.rooms[room.id].toFixed(1)} h</span>
            <span className="block text-[10px] text-sand-200">{room.label}</span>
          </div>
        </Html>
      ))}
    </>
  );
}
