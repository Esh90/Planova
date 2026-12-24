import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useState } from "react";
import { Vector3 } from "three";
import type { House } from "@/core/contracts";
import { planToWorld } from "@/core/geometry";

/** From this far away, in metres, the house is too small to find on the photo, so a pin marks it. */
const SHOW_FROM = 70;
/** The pin stands this far above the roof, so it doesn't sit on the house itself. */
const ABOVE_ROOF = 3;

/** A red pin over the house when the camera is far out, so the house can always be found. */
export function HouseBeacon({ house }: { house: House }) {
  const floors = Math.max(...house.rooms.map(({ floor }) => floor)) + 1;
  const top = planToWorld([house.plot.width / 2, house.plot.depth / 2, floors * house.storeyHeight + ABOVE_ROOF]);
  const [far, setFar] = useState(false);
  const [spot] = useState(() => new Vector3());

  useFrame(({ camera }) => {
    const away = camera.position.distanceTo(spot.set(...top)) > SHOW_FROM;
    if (away !== far) setFar(away);
  });

  if (!far) return null;
  return (
    <Html position={top} center zIndexRange={[15, 0]} style={{ pointerEvents: "none" }}>
      <div className="flex -translate-y-1/2 flex-col items-center">
        <span className="whitespace-nowrap rounded-full bg-problem px-3 py-1 text-sm font-semibold text-white shadow-lg">Your house</span>
        <span aria-hidden className="h-5 w-0.5 bg-problem" />
        <span aria-hidden className="size-3 rounded-full border-2 border-white bg-problem shadow" />
      </div>
    </Html>
  );
}
