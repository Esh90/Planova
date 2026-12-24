import type { RefObject } from "react";
import type { House, Neighbour } from "@/core/contracts";
import { useLookInput } from "./useLookInput";
import { useWalker } from "./useWalker";
import type { WalkInput } from "./walkInput";

interface Props { house: House; neighbours: Neighbour[]; inputRef: RefObject<WalkInput> }

/** First-person walking: keys or joystick to move, mouse or finger to look. */
export function WalkControls({ house, neighbours, inputRef }: Props) {
  useLookInput(inputRef);
  useWalker(house, neighbours, inputRef);
  return null;
}
