/**
 * The studio's look, from the shared UI kit in src/ui, for the controls that float over the 3D view:
 * pale pill bars like the view switch, and white cards like the side panel.
 */
export const BAR = "rounded-lg bg-sand-100 p-1 shadow-2xl";
export const BAR_ITEM = "flex min-h-9 items-center gap-2 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors "
  + "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-500";
export const BAR_ON = "bg-white text-navy-900 shadow-sm";
export const BAR_OFF = "text-navy-400 hover:text-navy-900";
export const CARD = "rounded-[1.125rem] bg-white p-4 text-navy-900 shadow-2xl";
export const CARD_TITLE = "text-sm font-semibold text-navy-900";
export const CARD_NOTE = "text-xs text-navy-400";
/** Clear of the view switch the studio keeps along the bottom of the stage. */
export const ABOVE_VIEW_SWITCH = "bottom-[4.25rem] lg:bottom-[5.75rem]";
/** A round white button for holding to turn or look. */
export const ROUND_BUTTON = "grid size-11 touch-none select-none place-items-center rounded-full bg-white text-navy-900 shadow-2xl transition-colors hover:bg-sand-100";
export const PILL_BUTTON = "h-11 touch-none select-none rounded-full bg-white px-4 text-sm font-medium text-navy-900 shadow-2xl transition-colors hover:bg-sand-100";
/** A small frosted pill that floats over the view, for hints that should not hide it. */
export const GLASS_PILL = "rounded-full bg-white/90 shadow-lg backdrop-blur-sm";
export const FOCUS_RING = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-500";
