import { Html } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import { MeshBasicMaterial } from "three";
import type { House, TestResult } from "@/core/contracts";
import { planToWorld, rectCenter } from "@/core/geometry";
import { STATUS_ICON, STATUS_WORD, statusColor } from "./statusColor";

/** The tinted volume stops short of the ceiling so the room's shape stays readable. */
const VOLUME_HEADROOM = 0.4;
const VOLUME_OPACITY = 0.16;
const FLOOR_OPACITY = 0.42;
const FLOOR_LIFT = 0.025;
const LABEL_HEIGHT = 2.4;

interface Props { house: House; roomIds: string[]; status: TestResult["status"]; title: string }

/** Rooms a test points at, tinted red or green, each with a label in words as well as colour. */
export function RoomHighlights({ house, roomIds, status, title }: Props) {
  const materials = useMemo(() => {
    const color = statusColor(status);
    const make = (opacity: number) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
    return { volume: make(VOLUME_OPACITY), floor: make(FLOOR_OPACITY) };
  }, [status]);
  useEffect(() => () => { materials.volume.dispose(); materials.floor.dispose(); }, [materials]);
  const rooms = house.rooms.filter((room) => roomIds.includes(room.id));

  return (
    <>
      {rooms.map((room) => {
        const level = room.floor * house.storeyHeight;
        const height = house.storeyHeight - VOLUME_HEADROOM;
        const [cx, cy] = rectCenter(room);
        return (
          <group key={room.id}>
            <mesh position={planToWorld([cx, cy, level + height / 2])} material={materials.volume} renderOrder={1}>
              <boxGeometry args={[room.w, height, room.d]} />
            </mesh>
            <mesh position={planToWorld([cx, cy, level + FLOOR_LIFT])} rotation={[-Math.PI / 2, 0, 0]} material={materials.floor} renderOrder={1}>
              <planeGeometry args={[room.w, room.d]} />
            </mesh>
            <Html position={planToWorld([cx, cy, level + LABEL_HEIGHT])} center zIndexRange={[20, 0]}>
              <div className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold text-white shadow ${status === "pass" ? "bg-fixed" : status === "fail" ? "bg-problem" : "bg-navy-500"}`}>
                <span aria-hidden>{STATUS_ICON[status]} </span>{STATUS_WORD[status]}: {room.label}
                <span className="sr-only">. {title}</span>
              </div>
            </Html>
          </group>
        );
      })}
    </>
  );
}
