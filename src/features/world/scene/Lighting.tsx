import { Environment, Sky } from "@react-three/drei";
import { Suspense } from "react";
import { Color, SRGBColorSpace } from "three";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import { GROUND_FILL, SKY_FILL, SUN_TINT, type Tint } from "../materials/palette";
import { Fallback } from "./Fallback";
import { QUALITY_SHADOW_MAP, type Quality } from "./quality";

/** A real daylight sky from Poly Haven (CC0), for natural light and reflections. */
const SKY_HDRI = "/hdri/kloofendal_48d_partly_cloudy_puresky.hdr";
const HDRI_INTENSITY = 0.6;
const SUN_INTENSITY = 3.4;
const FILL_INTENSITY = 0.45;
/** A clear sky: little haze, strong blue. */
const SKY_HAZE = 2.2;
const SKY_BLUE = 1.8;

const colour = ([r, g, b]: Tint) => new Color().setRGB(r, g, b, SRGBColorSpace);

/** Sun direction in plan terms: from the street side and to the left, so the front of the house is sunlit. */
const SUN_OFFSET: [number, number, number] = [-16, -22, 26];
const SHADOW_EXTENT = 22;

/** Sky, image-based light from that sky, and one soft-shadowed sun. */
export function Lighting({ house, quality }: { house: House; quality: Quality }) {
  const shadowMap = QUALITY_SHADOW_MAP[quality];
  const { width, depth } = house.plot;
  const center = planToWorld([width / 2, depth / 2, 0]);
  const sun = planToWorld([width / 2 + SUN_OFFSET[0], depth / 2 + SUN_OFFSET[1], SUN_OFFSET[2]]);
  const drawnSky = (
    <Environment resolution={256} frames={1} environmentIntensity={0.9}>
      <Sky sunPosition={sun} turbidity={SKY_HAZE} rayleigh={SKY_BLUE} distance={450} />
    </Environment>
  );
  return (
    <>
      <Sky sunPosition={sun} turbidity={SKY_HAZE} rayleigh={SKY_BLUE} mieCoefficient={0.003} mieDirectionalG={0.8} distance={450} />
      {/* The drawn sky lights the scene at once; the photographed sky takes over when it arrives. */}
      <Fallback fallback={drawnSky}>
        <Suspense fallback={drawnSky}>
          <Environment files={SKY_HDRI} environmentIntensity={HDRI_INTENSITY} />
        </Suspense>
      </Fallback>
      <hemisphereLight args={[colour(SKY_FILL), colour(GROUND_FILL), FILL_INTENSITY]} />
      <directionalLight
        position={sun} intensity={SUN_INTENSITY} color={colour(SUN_TINT)} castShadow
        shadow-mapSize={[shadowMap, shadowMap]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-SHADOW_EXTENT} shadow-camera-right={SHADOW_EXTENT}
        shadow-camera-top={SHADOW_EXTENT} shadow-camera-bottom={-SHADOW_EXTENT}
        shadow-camera-near={1} shadow-camera-far={120}
      >
        <object3D attach="target" position={center} />
      </directionalLight>
    </>
  );
}
