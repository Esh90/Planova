import { useEffect } from "react";
import { Plane, Vector3 } from "three";
import type { House, TestResult } from "@/core/contracts";
import type { SurfaceMaterials } from "../materials/createMaterials";
import type { Surface } from "../materials/surfaces";

/** Walls are cut this far above the floor the evidence is on, like a doll's house with its lid off. */
export const CUT_ABOVE_FLOOR = 2.4;
/** Surfaces that belong to the surroundings, not the house, are never cut. */
const UNCUT: ReadonlySet<Surface> = new Set(["ground", "street", "kerb", "neighbour", "neighbourRoof"]);

/** Height to cut the house at so a test's evidence shows from above, or null when nothing needs showing. */
export function cutawayHeight(house: House, test: TestResult | null): number | null {
  if (!test) return null;
  const { path, roomIds } = test.evidence;
  const floors = [
    ...(path ?? []).map(([, , z]) => Math.floor(z / house.storeyHeight)),
    ...house.rooms.filter((room) => roomIds?.includes(room.id)).map((room) => room.floor),
  ];
  if (floors.length === 0) return null;
  return Math.min(...floors) * house.storeyHeight + CUT_ABOVE_FLOOR;
}

/** Clips the house's materials above `height`; null removes the cut. */
export function useCutaway(materials: SurfaceMaterials, height: number | null): void {
  useEffect(() => {
    if (height === null) return;
    // Keeps everything below the plane: points where -y + height >= 0.
    const plane = new Plane(new Vector3(0, -1, 0), height);
    const cut = (Object.keys(materials) as Surface[]).filter((surface) => !UNCUT.has(surface)).map((surface) => materials[surface]);
    cut.forEach((material) => { material.clippingPlanes = [plane]; material.needsUpdate = true; });
    return () => cut.forEach((material) => { material.clippingPlanes = null; material.needsUpdate = true; });
  }, [materials, height]);
}
