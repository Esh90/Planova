"use client";

import { useState } from "react";
import type { House, TestResult } from "@/core/contracts";
import { Segmented } from "@/ui";
import { floorsOf } from "./drawing";
import { PlanDrawing } from "./PlanDrawing";

const FLOOR_NAMES = ["Ground floor", "Upper floor"];

interface FloorPlanProps {
  house: House;
  test?: TestResult | null;
  drawn?: boolean;
  focusId?: string | null;
  onFocus?: (roomId: string | null) => void;
}

/** The drawing with a floor switch, on the dark stage. Opens on the floor where the shown test found something. */
export function FloorPlan({ house, test, drawn, focusId, onFocus }: FloorPlanProps) {
  const floors = floorsOf(house);
  const [picked, setPicked] = useState<{ floor: number; test: TestResult | null | undefined } | null>(null);
  const focusFloor = house.rooms.find(({ id }) => id === focusId)?.floor;
  const testFloor = house.rooms.find(({ id }) => test?.evidence.roomIds?.includes(id))?.floor;
  const wanted = picked && picked.test === test ? picked.floor : testFloor ?? picked?.floor ?? 0;
  const floor = focusFloor ?? (floors.includes(wanted) ? wanted : 0);
  return (
    <div className="flex h-full min-h-0 flex-col">
      {floors.length > 1 && (
        <Segmented label="Floor" value={floor} onChange={(id) => setPicked({ floor: id, test })} className="mx-auto my-3 w-fit"
          options={floors.map((id) => ({ id, label: FLOOR_NAMES[id] }))} />
      )}
      <div className="min-h-0 flex-1"><PlanDrawing key={floor} onNavy house={house} floor={floor} test={test} drawn={drawn} focusId={focusId} onFocus={onFocus} /></div>
    </div>
  );
}
