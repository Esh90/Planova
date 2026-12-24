"use client";

import { useState } from "react";
import type { House, TestResult } from "@/core/contracts";
import { Chip } from "@/ui";
import { floorsOf } from "./drawing";
import { PlanDrawing } from "./PlanDrawing";

const FLOOR_NAMES = ["Ground floor", "Upper floor"];

/** The drawing with a floor switch. Opens on the floor where the shown test found something. */
export function FloorPlan({ house, test }: { house: House; test?: TestResult | null }) {
  const floors = floorsOf(house);
  const [picked, setPicked] = useState<{ floor: number; test: TestResult | null | undefined } | null>(null);
  const testFloor = house.rooms.find(({ id }) => test?.evidence.roomIds?.includes(id))?.floor;
  const wanted = picked && picked.test === test ? picked.floor : testFloor ?? picked?.floor ?? 0;
  const floor = floors.includes(wanted) ? wanted : 0;
  return (
    <div className="flex h-full min-h-0 flex-col">
      {floors.length > 1 && (
        <div className="flex justify-center gap-2 p-2">
          {floors.map((id) => <Chip key={id} selected={id === floor} onClick={() => setPicked({ floor: id, test })}>{FLOOR_NAMES[id]}</Chip>)}
        </div>
      )}
      <div className="min-h-0 flex-1"><PlanDrawing house={house} floor={floor} test={test} /></div>
    </div>
  );
}
