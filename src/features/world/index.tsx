import type { WorldProps } from "@/core/contracts";

/** Placeholder until the 3D world (E3) replaces it. */
export function World({ house, mode, activeTest }: WorldProps) {
  return (
    <div className="grid h-full min-h-96 place-items-center bg-navy-900 p-6 text-center text-sand-200">
      3D view: {house.rooms.length} rooms, {mode} mode{activeTest ? `, showing: ${activeTest.title}` : ""}
    </div>
  );
}
