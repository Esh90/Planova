/** Switches the camera to your neighbour's window and back. */
export function NeighbourViewButton({ viewing, onToggle }: { viewing: boolean; onToggle: () => void }) {
  return (
    <button
      type="button" onClick={onToggle} aria-pressed={viewing}
      className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-navy-500 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:bg-navy-700"
    >
      {viewing ? "Back to your house" : "See from your neighbour's window"}
    </button>
  );
}
