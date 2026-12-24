/** Short instructions for walking, matched to the device. */
export function WalkHelp() {
  return (
    <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-navy-900/70 px-4 py-1.5 text-sm text-sand-50">
      <span className="pointer-coarse:hidden">Drag to look around. W / S to walk, A / D to step sideways, ← / → to turn, Shift to run.</span>
      <span className="hidden pointer-coarse:inline">Drag to look around. Use the circle to walk and the arrows to turn.</span>
    </p>
  );
}
