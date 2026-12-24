/** The light frosted boxes that rest on the map. */
export const GLASS = "border border-white/55 bg-navy-50/85 text-navy-900 shadow-[0_10px_30px] shadow-navy-900/10 backdrop-blur-xl";
export const BOX = `${GLASS} rounded-[1.125rem]`;
export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-900";
/** A small choice inside a box. */
export const CHOICE = `min-h-9 rounded-[0.625rem] border text-sm font-medium transition-colors ${FOCUS}`;
export const CHOICE_OFF = "border-white/65 bg-white/20 hover:bg-white/60";
const SLIDE = "transition-[opacity,translate] duration-700 ease-out starting:opacity-0 motion-reduce:transition-none";
/** After the map has settled, boxes slide in one after another from the side where they rest. On a phone they rise. */
export const ARRIVE = `${SLIDE} starting:translate-y-5 lg:starting:translate-y-0 lg:starting:-translate-x-10`;
export const ARRIVE_RIGHT = `${SLIDE} starting:-translate-y-5 lg:starting:translate-y-0 lg:starting:translate-x-10`;
export const RISE = `${SLIDE} starting:translate-y-5`;
