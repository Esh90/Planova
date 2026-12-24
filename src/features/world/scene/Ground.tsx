import { useEffect, useMemo } from "react";
import { Color, MeshStandardMaterial } from "three";
import type { House } from "@/core/contracts";
import { GROUND_SIZE, SATELLITE_GROUND_SIZE } from "../constants";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { groundGeometry } from "../satellite/groundGeometry";
import type { Satellite } from "../satellite/useSatellite";

/** Just below the house's ground floor finish, so the two never flicker. */
const GROUND_LEVEL = -0.005;
/** Plain ground continues beyond the photo, just below it. */
const OUTER_LEVEL = -0.03;
/** The photo already contains real daylight, so it takes less of our light to avoid washing out. */
const PHOTO_BRIGHTNESS = 0.8;
const PHOTO_SKY_LIGHT = 0.35;

interface Props { house: House; materials: SurfaceMaterials; satellite: Satellite | null }

/** Ground around the plot: real satellite imagery for a real plot, otherwise grass at real-world size. */
export function Ground({ house, materials, satellite }: Props) {
  const { plot } = house;
  const plain = useMemo(() => groundGeometry(plot, GROUND_SIZE, satellite ? OUTER_LEVEL : GROUND_LEVEL, null), [plot, satellite]);
  const imaged = useMemo(() => satellite && groundGeometry(plot, SATELLITE_GROUND_SIZE, GROUND_LEVEL, satellite), [plot, satellite]);
  const photo = useMemo(() => satellite && new MeshStandardMaterial({
    map: satellite.texture, roughness: 1, color: new Color().setScalar(PHOTO_BRIGHTNESS), envMapIntensity: PHOTO_SKY_LIGHT,
  }), [satellite]);
  useEffect(() => () => plain.dispose(), [plain]);
  useEffect(() => () => imaged?.dispose(), [imaged]);
  useEffect(() => () => photo?.dispose(), [photo]);
  return (
    <>
      <mesh geometry={plain} material={materials.ground} receiveShadow />
      {imaged && photo && <mesh geometry={imaged} material={photo} receiveShadow />}
    </>
  );
}
