import { classNames } from "./classNames";

const PATHS = {
  arrowLeft: "M19 12H5M11 6l-6 6 6 6",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  arrowUpRight: "M7 17L17 7M9 7h8v8",
  chevronDown: "M6 9l6 6 6-6",
  pin: "M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
  car: "M4 15v-3l2.2-5h11.6L20 12v5H4zM4 12h16M7 17v2M17 17v2M7.5 14.5h1M15.5 14.5h1",
  door: "M6 20V4h9v16M4 20h16M12 12v.5M15 6l3 1v13",
  eye: "M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5",
  arrowUp: "M12 19V5M6 11l6-6 6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6L6 18",
  alert: "M12 6v7M12 17.5v.01",
  minus: "M6 12h12",
  mic: "M12 4a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0v-5A2.5 2.5 0 0 0 12 4zM6 11.5a6 6 0 0 0 12 0M12 17.5V21",
  search: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15.5 15.5L20 20",
  turnLeft: "M4 5v5h5M4.6 10A8 8 0 1 1 4 13",
  turnRight: "M20 5v5h-5M19.4 10A8 8 0 1 0 20 13",
  play: "M8 5.5v13l10-6.5z",
  pause: "M9 6v12M15 6v12",
  plus: "M6 12h12M12 6v12",
  home: "M4 11l8-7 8 7M6.5 9.5V20h11V9.5M10.5 20v-5h3v5",
  building: "M6 20V4h12v16M4 20h16M10 8h.01M14 8h.01M10 12h.01M14 12h.01M11 20v-4h2v4",
  info: "M12 11v6M12 7.5v.01",
  undo: "M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3",
  stop: "M7 7h10v10H7z",
} as const;

export type IconName = keyof typeof PATHS;

/** Always decorative: the words beside it, or the button's label, carry the meaning. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      className={classNames("size-5 shrink-0", className)}><path d={PATHS[name]} /></svg>
  );
}
