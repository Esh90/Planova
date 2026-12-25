import type { LngLat } from "@/features/map/geo";

/**
 * A mapped building. `place` marks a point such as a shop or hostel whose building has no outline in
 * the map yet: it stops a plot being placed on it, but is not drawn as a neighbour.
 */
export interface MappedBuilding { id: string; outline: LngLat[]; floors?: number; place?: boolean }

/** Any service that knows which buildings stand around a point. */
export interface NeighbourSource {
  buildingsNear(center: { lat: number; lng: number }): Promise<MappedBuilding[]>;
}
