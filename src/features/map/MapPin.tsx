"use client";

import { type Map as MapLibreMap, Marker } from "maplibre-gl";
import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { LngLat } from "./geo";

interface MapPinProps {
  map: MapLibreMap;
  position: LngLat;
  /** Pixels to the right and down. */
  offset?: [x: number, y: number];
  /** Degrees clockwise. */
  turn?: number;
  children: ReactNode;
}

/** Keeps something at a place on the map while the map moves. */
export function MapPin({ map, position: [lng, lat], offset: [right, down] = [0, 0], turn = 0, children }: MapPinProps) {
  const [element] = useState(() => document.createElement("div"));
  const [marker] = useState(() => new Marker({ element }));
  // Moved rather than made again, so a label doesn't blink while the plot is dragged.
  useEffect(() => { marker.setLngLat([lng, lat]).setOffset([right, down]).setRotation(turn); }, [marker, lng, lat, right, down, turn]);
  useEffect(() => { marker.addTo(map); return () => { marker.remove(); }; }, [marker, map]);
  return createPortal(children, element);
}
