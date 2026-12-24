/** Short instructions for walking, matched to the device. */
export function WalkHelp() {
  return (
    <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-navy-900/70 px-4 py-1.5 text-sm text-sand-50">
      <span className="pointer-coarse:hidden">Click to look around. W A S D to walk, Shift to run, Esc to free the mouse.</span>
      <span className="hidden pointer-coarse:inline">Drag to look around. Use the circle to walk.</span>
    </p>
  );
}
