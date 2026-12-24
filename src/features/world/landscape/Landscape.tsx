import { useEffect, useMemo, useState } from "react";
import { Color, DoubleSide, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from "three";
import type { House } from "@/core/contracts";
import { gateOpening, planToWorld, rectCenter } from "@/core/geometry";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { QuadBuffer, planBox } from "../mesh/quadBuffer";
import { TREE, canopyGeometry, leafTexture } from "./trees";

/** Planting sizes in metres. The footpath in front of the plot is raised by a kerb. */
const FOOTPATH_TOP = 0.15;
const STRIP = { front: -0.75, back: -0.12, height: 0.12, gateGap: 0.15 };
const TREE_FROM_EDGE = 0.9;
const TREE_LINE = -1.1;
const SHRUB = { spacing: 1.5, scale: 0.28, sink: 0.55 };
const LEAF_CUTOFF = 0.45;
/** Leaves facing the sun would glare white; a slightly darker, fully matt leaf keeps them green. */
const LEAF_SHADE = 0.8;
const LEAF_SKY_LIGHT = 0.5;
/** Gardens and courtyards at least this wide each way get a tree of their own, a little smaller. */
const GARDEN_TREE = { minSide: 3, scale: 0.75 };

/** Lawn strips along the boundary wall, shrubs in them, and a street tree either side of the gate. */
export function Landscape({ house, materials, onFootpath }: { house: House; materials: SurfaceMaterials; onFootpath: boolean }) {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [bark, setBark] = useState<Texture | null>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => setPhoto(image);
    image.src = "/textures/tree/leaves.jpg";
    new TextureLoader().loadAsync("/textures/tree/bark.jpg").then((texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.wrapS = texture.wrapT = RepeatWrapping;
      setBark(texture);
    }).catch(() => undefined);
  }, []);

  const leaves = useMemo(() => new MeshStandardMaterial({
    map: leafTexture(photo), alphaTest: LEAF_CUTOFF, side: DoubleSide, roughness: 1,
    color: new Color().setScalar(LEAF_SHADE), envMapIntensity: LEAF_SKY_LIGHT,
  }), [photo]);
  const trunk = useMemo(() => new MeshStandardMaterial({ map: bark, roughness: 1 }), [bark]);
  useEffect(() => () => { leaves.map?.dispose(); leaves.dispose(); }, [leaves]);
  useEffect(() => () => trunk.dispose(), [trunk]);

  const { width } = house.plot;
  const base = onFootpath ? FOOTPATH_TOP : 0;
  const layout = useMemo(() => {
    const gate = gateOpening(house);
    const [gateFrom, gateTo] = gate ? [gate.center[0] - gate.width / 2, gate.center[0] + gate.width / 2] : [width / 2, width / 2];
    const strips = [[0, gateFrom - STRIP.gateGap], [gateTo + STRIP.gateGap, width]].filter(([a, b]) => b - a > 0.5);
    const grass = new QuadBuffer();
    for (const [a, b] of strips) {
      const [min, max] = planBox(a, STRIP.front, b, STRIP.back, base, base + STRIP.height);
      grass.addBox(min, max, (face) => face !== "-y");
    }
    const shrubs = strips.flatMap(([a, b]) => Array.from({ length: Math.max(1, Math.floor((b - a) / SHRUB.spacing)) },
      (_, i) => planToWorld([a + ((i + 0.5) * (b - a)) / Math.max(1, Math.floor((b - a) / SHRUB.spacing)), (STRIP.front + STRIP.back) / 2, base + STRIP.height])));
    const trees = [TREE_FROM_EDGE, width - TREE_FROM_EDGE]
      .filter((x) => x < gateFrom - 1 || x > gateTo + 1)
      .map((x) => planToWorld([x, TREE_LINE, base]));
    const gardenTrees = house.rooms.filter((r) => r.type === "yard" && Math.min(r.w, r.d) >= GARDEN_TREE.minSide)
      .map((r) => planToWorld([...rectCenter(r), 0]));
    return { grass: grass.toGeometry(), shrubs, trees, gardenTrees };
  }, [house, width, base]);
  const canopies = useMemo(() => [canopyGeometry(11), canopyGeometry(23), canopyGeometry(5, SHRUB.scale), canopyGeometry(31, GARDEN_TREE.scale)], []);
  useEffect(() => () => layout.grass.dispose(), [layout]);
  useEffect(() => () => canopies.forEach((g) => g.dispose()), [canopies]);

  return (
    <group name="landscape">
      <mesh geometry={layout.grass} material={materials.ground} receiveShadow />
      {layout.shrubs.map((position, i) => (
        <mesh key={`shrub-${i}`} geometry={canopies[2]} material={leaves} position={[position[0], position[1] - SHRUB.sink, position[2]]} />
      ))}
      {layout.trees.map((position, i) => (
        <group key={`tree-${i}`} position={position}>
          <mesh position={[0, TREE.trunkHeight / 2 + 0.4, 0]} material={trunk} castShadow>
            <cylinderGeometry args={[TREE.trunkRadius * 0.7, TREE.trunkRadius, TREE.trunkHeight + 0.8, 10]} />
          </mesh>
          <mesh geometry={canopies[i % 2]} material={leaves} />
        </group>
      ))}
      {layout.gardenTrees.map((position, i) => (
        <group key={`garden-tree-${i}`} position={position}>
          <mesh position={[0, (TREE.trunkHeight * GARDEN_TREE.scale) / 2 + 0.3, 0]} material={trunk} castShadow>
            <cylinderGeometry args={[TREE.trunkRadius * 0.6, TREE.trunkRadius * 0.9, TREE.trunkHeight * GARDEN_TREE.scale + 0.6, 10]} />
          </mesh>
          <mesh geometry={canopies[3]} material={leaves} />
        </group>
      ))}
    </group>
  );
}
