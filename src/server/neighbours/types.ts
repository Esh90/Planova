import type { LngLat } from "@/features/map/geo";

export interface MappedBuilding { id: string; outline: LngLat[]; floors?: number }

/** Any service that knows which buildings stand around a point. */
export interface NeighbourSource {
  buildingsNear(center: { lat: number; lng: number }): Promise<MappedBuilding[]>;
}
