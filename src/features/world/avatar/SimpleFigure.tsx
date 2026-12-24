import type { SurfaceMaterials } from "../materials/createMaterials";

/** Person proportions in metres: about 1.7 m tall, like the avatar models. */
const BODY_RADIUS = 0.2;
const BODY_LENGTH = 0.9;
const BODY_CENTRE = 0.85;
const HEAD_RADIUS = 0.13;
const HEAD_CENTRE = 1.55;

/** A plain stand-in person, shown while an avatar loads or if its file is missing. */
export function SimpleFigure({ materials }: { materials: SurfaceMaterials }) {
  return (
    <group name="simple-figure">
      <mesh position={[0, BODY_CENTRE, 0]} material={materials.frame} castShadow>
        <capsuleGeometry args={[BODY_RADIUS, BODY_LENGTH, 4, 12]} />
      </mesh>
      <mesh position={[0, HEAD_CENTRE, 0]} material={materials.ceiling} castShadow>
        <sphereGeometry args={[HEAD_RADIUS, 16, 12]} />
      </mesh>
    </group>
  );
}
