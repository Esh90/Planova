import { useEffect, useMemo } from "react";
import type { House } from "@/core/contracts";
import { createMaterials, type SurfaceMaterials } from "../materials/createMaterials";

/** Materials for the current finishes. Rebuilt only when a finish changes. */
export function useSurfaceMaterials(finishes: House["finishes"]): SurfaceMaterials {
  const { style, wall, floor, accent } = finishes;
  const materials = useMemo(() => createMaterials({ style, wall, floor, accent }), [style, wall, floor, accent]);
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);
  return materials;
}
