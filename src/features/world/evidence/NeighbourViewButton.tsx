/** Switches the camera to your neighbour's window and back. */
export function NeighbourViewButton({ viewing, onToggle }: { viewing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button" onClick={onToggle} aria-pressed={viewing}
      className="absolute right-3 top-16 min-h-9 rounded-full bg-navy-500 px-4 py-1.5 text-sm font-medium text-white shadow-2xl transition-colors hover:bg-navy-700 lg:right-6 lg:top-20"
    >
      {viewing ? "Back to your house" : "See from your neighbour's window"}
    </button>
  );
}
