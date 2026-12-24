import type { RefObject } from "react";
import type { House } from "@/core/contracts";
import { useIntro } from "./useIntro";

/** The opening flight: down from the sky to the plot, while the house rises between its neighbours. */
export function Intro({ house, riseRef, onDone }: { house: House; riseRef: RefObject<number>; onDone: () => void }) {
  useIntro(house, riseRef, onDone);
  return null;
}
