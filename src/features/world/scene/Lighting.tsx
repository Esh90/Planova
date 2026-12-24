import { Environment, Sky, Stars } from "@react-three/drei";
import { Suspense } from "react";
import { Color, SRGBColorSpace } from "three";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";
import type { LightState } from "../daylight/daylight";
import { GROUND_FILL, MOON_TINT, SKY_FILL, type Tint } from "../materials/palette";
import { Fallback } from "./Fallback";
import { QUALITY_SHADOW_MAP, type Quality } from "./quality";

/** A real daylight sky from Poly Haven (CC0), for natural light and reflections. */
const SKY_HDRI = "/hdri/kloofendal_48d_partly_cloudy_puresky.hdr";
/** A clear sky: little haze, strong blue. */
const SKY_HAZE = 2.2;
const SKY_BLUE = 1.8;
/** The sky dome is larger than the farthest the camera can pull back, so it always surrounds the view. */
const SKY_DISTANCE = 15000;
/** The sun light stands this far from the plot along the sun's direction. */
const SUN_DISTANCE = 60;
const SHADOW_EXTENT = 22;
/** Soft blue moonlight from high in the sky, so the house is never pitch black at night. */
const MOON = { intensity: 0.45, from: [-10, 12, 30] as [number, number, number] };
const STARS_FROM = 0.15;

const colour = ([r, g, b]: Tint) => new Color().setRGB(r, g, b, SRGBColorSpace);

interface Props { house: House; quality: Quality; light: LightState }

/** Sky, image-based light from that sky, the real sun for the chosen day and hour, and moonlight after dark. */
export function Lighting({ house, quality, light }: Props) {
  const shadowMap = QUALITY_SHADOW_MAP[quality];
  const { width, depth } = house.plot;
  const center = planToWorld([width / 2, depth / 2, 0]);
  const [dx, dy, dz] = light.sunDirection;
  const skySun: [number, number, number] = [dx * SKY_DISTANCE, dy * SKY_DISTANCE, dz * SKY_DISTANCE];
  const sun: [number, number, number] = [center[0] + dx * SUN_DISTANCE, center[1] + dy * SUN_DISTANCE, center[2] + dz * SUN_DISTANCE];
  const moon = planToWorld([width / 2 + MOON.from[0], depth / 2 + MOON.from[1], MOON.from[2]]);
  const drawnSky = (
    <Environment resolution={256} frames={1} environmentIntensity={light.skyLight * 1.5}>
      <Sky sunPosition={skySun} turbidity={SKY_HAZE} rayleigh={SKY_BLUE} distance={SKY_DISTANCE} />
    </Environment>
  );
  return (
    <>
      <Sky sunPosition={skySun} turbidity={SKY_HAZE} rayleigh={SKY_BLUE} mieCoefficient={0.003} mieDirectionalG={0.8} distance={SKY_DISTANCE} />
      {light.stars > STARS_FROM && <Stars radius={3500} depth={500} count={2500} factor={70} fade speed={0.4} />}
      {/* The drawn sky lights the scene at once; the photographed sky takes over when it arrives. */}
      <Fallback fallback={drawnSky}>
        <Suspense fallback={drawnSky}>
          <Environment files={SKY_HDRI} environmentIntensity={light.skyLight} />
        </Suspense>
      </Fallback>
      <hemisphereLight args={[colour(SKY_FILL), colour(GROUND_FILL), light.fill]} />
      <directionalLight
        position={sun} intensity={light.sunIntensity} color={colour(light.sunColour)} castShadow={light.sunIntensity > 0}
        shadow-mapSize={[shadowMap, shadowMap]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-SHADOW_EXTENT} shadow-camera-right={SHADOW_EXTENT}
        shadow-camera-top={SHADOW_EXTENT} shadow-camera-bottom={-SHADOW_EXTENT}
        shadow-camera-near={1} shadow-camera-far={120}
      >
        <object3D attach="target" position={center} />
      </directionalLight>
      {light.day < 1 && <directionalLight position={moon} intensity={MOON.intensity * (1 - light.day)} color={colour(MOON_TINT)} />}
    </>
  );
}
