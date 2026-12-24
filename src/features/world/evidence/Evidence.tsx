import type { House, TestResult } from "@/core/contracts";
import { PathRibbon } from "./PathRibbon";
import { RoomHighlights } from "./RoomHighlights";
import { SightLines } from "./SightLines";

/**
 * Draws whatever proof a family test result carries: a walking route, sight lines and rooms. From the
 * neighbour's window the view itself is the proof, so the sight lines step aside.
 */
interface Props {
  house: House;
  test: TestResult;
  fromNeighbour: boolean;
  /** When a person is walking the route, rooms light up only once they have walked into them. */
  reachedRooms?: ReadonlySet<string>;
}

export function Evidence({ house, test, fromNeighbour, reachedRooms }: Props) {
  const { path, rays } = test.evidence;
  const roomIds = reachedRooms ? test.evidence.roomIds?.filter((id) => reachedRooms.has(id)) : test.evidence.roomIds;
  return (
    <group name="evidence">
      {path && path.length > 1 && <PathRibbon path={path} status={test.status} />}
      {rays && rays.length > 0 && !fromNeighbour && <SightLines rays={rays} status={test.status} />}
      {roomIds && roomIds.length > 0 && <RoomHighlights house={house} roomIds={roomIds} status={test.status} title={test.title} />}
    </group>
  );
}
