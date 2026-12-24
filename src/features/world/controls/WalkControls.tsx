import type { RefObject } from "react";
import type { House, Neighbour } from "@/core/contracts";
import type { Collider } from "@/core/geometry";
import { useLookInput } from "./useLookInput";
import { useWalker } from "./useWalker";
import type { WalkInput } from "./walkInput";

interface Props { house: House; neighbours: Neighbour[]; furniture: Collider[]; inputRef: RefObject<WalkInput> }

/** First-person walking: keys or joystick to move, mouse or finger to look. */
export function WalkControls({ house, neighbours, furniture, inputRef }: Props) {
  useLookInput(inputRef);
  useWalker(house, neighbours, furniture, inputRef);
  return null;
}
