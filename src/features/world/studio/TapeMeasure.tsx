import { Html, Line } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { type ReactNode, useMemo, useState } from "react";
import type { Vector3 } from "three";
import { statusColor } from "../evidence/statusColor";
import { lengthLabel } from "./measure";

/** A click that moved further than this, in pixels, was a drag to turn the view, not a pick. */
const CLICK_SLOP = 4;
const MARK_RADIUS = 0.1;
/** Labels sit a little above the line so they never hide in a wall. */
const LABEL_LIFT = 0.25;

interface Props { active: boolean; children: ReactNode }

/**
 * Click two points on the house or the ground to measure between them. A third click starts again.
 * While one point is down, the length follows the pointer.
 */
export function TapeMeasure({ active, children }: Props) {
  const [points, setPoints] = useState<Vector3[]>([]);
  const [hover, setHover] = useState<Vector3 | null>(null);
  // The brand sand colour, the same one the app uses for "check this".
  const tape = useMemo(() => statusColor("warn"), []);
  // Turning the tool off clears it, as React recommends for state that follows a prop.
  if (!active && (points.length > 0 || hover)) {
    setPoints([]);
    setHover(null);
  }
  const onClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > CLICK_SLOP) return;
    event.stopPropagation();
    const point = event.point.clone();
    setPoints((list) => (list.length >= 2 ? [point] : [...list, point]));
  };
  const onMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (points.length === 1) setHover(event.point.clone());
  };
  const end = points[1] ?? (points.length === 1 ? hover : null);
  return (
    <group onClick={active ? onClick : undefined} onPointerMove={active ? onMove : undefined}>
      {children}
      {active && points.map((point, i) => (
        <mesh key={i} position={point}>
          <sphereGeometry args={[MARK_RADIUS, 16, 12]} />
          <meshBasicMaterial color={tape} depthTest={false} />
        </mesh>
      ))}
      {active && points[0] && end && (
        <>
          <Line points={[points[0], end]} color={tape} lineWidth={4} depthTest={false} dashed={!points[1]} dashSize={0.15} gapSize={0.1} />
          <Html position={[(points[0].x + end.x) / 2, (points[0].y + end.y) / 2 + LABEL_LIFT, (points[0].z + end.z) / 2]} center zIndexRange={[30, 0]}>
            <span className="whitespace-nowrap rounded-md bg-navy-900/90 px-2 py-1 text-xs font-semibold text-sand-50 shadow">
              {lengthLabel(points[0].distanceTo(end))}
            </span>
          </Html>
        </>
      )}
    </group>
  );
}
