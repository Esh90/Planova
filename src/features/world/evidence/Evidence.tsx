import type { House, TestResult } from "@/core/contracts";
import { PathRibbon } from "./PathRibbon";
import { RoomHighlights } from "./RoomHighlights";
import { SightLines } from "./SightLines";

/**
 * Draws whatever proof a family test result carries: a walking route, sight lines and rooms. From the
 * neighbour's window the view itself is the proof, so the sight lines step aside.
 */
export function Evidence({ house, test, fromNeighbour }: { house: House; test: TestResult; fromNeighbour: boolean }) {
  const { path, rays, roomIds } = test.evidence;
  return (
    <group name="evidence">
      {path && path.length > 1 && <PathRibbon path={path} status={test.status} />}
      {rays && rays.length > 0 && !fromNeighbour && <SightLines rays={rays} status={test.status} />}
      {roomIds && roomIds.length > 0 && <RoomHighlights house={house} roomIds={roomIds} status={test.status} title={test.title} />}
    </group>
  );
}
