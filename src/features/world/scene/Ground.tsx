import { useEffect, useMemo } from "react";
import { Color, MeshStandardMaterial, type Texture } from "three";
import type { House } from "@/core/contracts";
import { GROUND_SIZE } from "../constants";
import type { SurfaceMaterials } from "../materials/createMaterials";
import { groundGeometry } from "../satellite/groundGeometry";
import type { Satellite } from "../satellite/useSatellite";

/** Just below the house's ground floor finish, so the two never flicker. */
const GROUND_LEVEL = -0.005;
/**
 * The wide, coarse photo lies well below the sharp one, and plain ground below both: far enough
 * apart that the depth buffer never mixes them up, even seen from a long way off.
 */
const FAR_LEVEL = -0.35;
const OUTER_LEVEL = -0.7;
/**
 * Each photo is drawn a little smaller than it is, because its tiles are not exactly centred on the
 * plot; this keeps its edge from ever showing.
 */
const PHOTO_USED = 0.86;
/** The photo already contains real daylight, so it takes less of our light to avoid washing out. */
const PHOTO_BRIGHTNESS = 0.8;
const PHOTO_SKY_LIGHT = 0.35;

interface Props { house: House; materials: SurfaceMaterials; satellite: Satellite | null }

/** A satellite photo as a matt surface that takes less of our light, since it already holds real daylight. */
export const photoMaterial = (map: Texture) => new MeshStandardMaterial({
  map, roughness: 1, color: new Color().setScalar(PHOTO_BRIGHTNESS), envMapIntensity: PHOTO_SKY_LIGHT,
});

/** Ground around the plot: real satellite imagery for a real plot, otherwise grass at real-world size. */
export function Ground({ house, materials, satellite }: Props) {
  const { plot } = house;
  const plain = useMemo(() => groundGeometry(plot, GROUND_SIZE, satellite ? OUTER_LEVEL : GROUND_LEVEL, null), [plot, satellite]);
  const imaged = useMemo(() => satellite && groundGeometry(plot, satellite.metres * PHOTO_USED, GROUND_LEVEL, satellite), [plot, satellite]);
  const wide = useMemo(() => satellite?.far && groundGeometry(plot, satellite.far.metres * PHOTO_USED, FAR_LEVEL, satellite.far), [plot, satellite]);
  const photo = useMemo(() => satellite && photoMaterial(satellite.texture), [satellite]);
  const widePhoto = useMemo(() => satellite?.far && photoMaterial(satellite.far.texture), [satellite]);
  useEffect(() => () => plain.dispose(), [plain]);
  useEffect(() => () => { imaged?.dispose(); wide?.dispose(); }, [imaged, wide]);
  useEffect(() => () => { photo?.dispose(); widePhoto?.dispose(); }, [photo, widePhoto]);
  return (
    <>
      <mesh geometry={plain} material={materials.ground} receiveShadow />
      {wide && widePhoto && <mesh geometry={wide} material={widePhoto} receiveShadow />}
      {imaged && photo && <mesh geometry={imaged} material={photo} receiveShadow />}
    </>
  );
}
