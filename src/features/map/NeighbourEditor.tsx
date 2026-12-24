import type { Neighbour } from "@/core/contracts";
import { Button, Chip } from "@/ui";

interface NeighbourEditorProps { neighbour: Neighbour; onFloors: (floors: number) => void; onRemove: () => void; onClose: () => void }

const FLOOR_COUNTS = [1, 2, 3, 4, 5];
const SOURCES: Record<Neighbour["floorsSource"], string> = {
  user: "Set by you.", osm: "From OpenStreetMap.", estimated: "This is our estimate. Please correct it.",
};

export function NeighbourEditor({ neighbour, onFloors, onRemove, onClose }: NeighbourEditorProps) {
  return (
    <section aria-label="Selected building" className="rounded-md bg-sand-50 p-4 ring-1 ring-sand-500">
      <h2 className="font-semibold text-navy-900">How many floors does this building have?</h2>
      <p className="mt-1 text-sm text-navy-400">{SOURCES[neighbour.floorsSource]}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {FLOOR_COUNTS.map((count) => <Chip key={count} selected={count === neighbour.floors} onClick={() => onFloors(count)}>{count}</Chip>)}
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="small" onClick={onClose}>Done</Button>
        <Button size="small" variant="quiet" onClick={onRemove}>Remove this building</Button>
      </div>
    </section>
  );
}
