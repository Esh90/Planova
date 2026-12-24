/** Short instructions for watching someone walk. */
export function AvatarHelp() {
  return (
    <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-navy-900/70 px-4 py-1.5 text-sm text-sand-50">
      Drag to look round them, scroll to zoom in or out, double-click to reset the view.
    </p>
  );
}

/** Short instructions for walking, matched to the device. */
export function WalkHelp() {
  return (
    <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-navy-900/70 px-4 py-1.5 text-sm text-sand-50">
      <span className="pointer-coarse:hidden">Drag or scroll to look around, or click a side to turn. W / S walk, A / D step, ← / → turn, R / F look up and down.</span>
      <span className="hidden pointer-coarse:inline">Drag to look around. Use the circle to walk and the buttons to turn or look up and down.</span>
    </p>
  );
}
