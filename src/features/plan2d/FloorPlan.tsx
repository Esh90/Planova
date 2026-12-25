"use client";

import { useState, useSyncExternalStore } from "react";
import type { House, TestResult } from "@/core/contracts";
import { useProject } from "@/store/project";
import { Segmented } from "@/ui";
import { floorsOf } from "./drawing";
import { PlanDrawing } from "./PlanDrawing";

const FLOOR_NAMES = ["Ground floor", "First floor", "Second floor", "Third floor"];

/** The same width at which the side panel moves next to the plan. */
const WIDE = "(min-width: 64rem)";
const onWidthChange = (tell: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};

interface FloorPlanProps {
  house: House;
  test?: TestResult | null;
  drawn?: boolean;
  focusId?: string | null;
  onFocus?: (roomId: string | null) => void;
}

/** The drawing sheet with a floor switch. Opens on the floor where the shown test found something. */
export function FloorPlan({ house, test, drawn, focusId, onFocus }: FloorPlanProps) {
  const cars = useProject(({ brief }) => brief.cars);
  const wide = useSyncExternalStore(onWidthChange, () => window.matchMedia(WIDE).matches, () => true);
  const floors = floorsOf(house);
  const [picked, setPicked] = useState<{ floor: number; test: TestResult | null | undefined } | null>(null);
  const focusFloor = house.rooms.find(({ id }) => id === focusId)?.floor;
  const testFloor = house.rooms.find(({ id }) => test?.evidence.roomIds?.includes(id))?.floor;
  const wanted = picked && picked.test === test ? picked.floor : testFloor ?? picked?.floor ?? 0;
  const floor = focusFloor ?? (floors.includes(wanted) ? wanted : 0);
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.125rem] bg-white p-1 lg:p-1.5">
      {floors.length > 1 && (
        <Segmented label="Floor" value={floor} onChange={(id) => setPicked({ floor: id, test })} className="mx-auto mt-2 w-fit"
          options={floors.map((id) => ({ id, label: FLOOR_NAMES[id] }))} />
      )}
      <div className="min-h-0 flex-1">
        <PlanDrawing key={floor} house={house} floor={floor} title={`${FLOOR_NAMES[floor]} plan`} cars={cars} compact={!wide} test={test} drawn={drawn} focusId={focusId} onFocus={onFocus} />
      </div>
    </div>
  );
}
