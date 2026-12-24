/**
 * Line icons for the world's controls, drawn on a 24-unit grid with round 1.75-unit strokes in the
 * text colour. Our own drawings, so there is no icon package to add.
 */
const PATHS = {
  build: <><path d="M3 21h18" /><path d="M5 21V10.5L12 4l7 6.5V21" /><path d="M5 14h14M5 17.5h14" /><path d="M10 10.5h4" /></>,
  family: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20c0-3.3 2.5-5.8 5.5-5.8s5.5 2.5 5.5 5.8" /><circle cx="17" cy="9" r="2.4" /><path d="M16 14.3c2.8.2 4.5 2.5 4.5 5.2" /></>,
  styles: <><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1 0 1.6-.7 1.6-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.5 1.5-1.5h1.8a4.9 4.9 0 0 0 4.9-4.9C21 6.8 17 3.5 12 3.5z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7.3" r="1" /><circle cx="14.6" cy="7.3" r="1" /></>,
  compare: <><path d="M4 8h15l-3.5-3.5" /><path d="M20 16H5l3.5 3.5" /></>,
  video: <><rect x="3" y="6" width="12.5" height="12" rx="2" /><path d="M15.5 10.5 21 7.5v9l-5.5-3" /></>,
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />,
  photo: <><path d="M4.5 8h2.8l1.8-2.6h5.8L16.7 8h2.8c.8 0 1.5.7 1.5 1.5v8.8c0 .8-.7 1.5-1.5 1.5h-15c-.8 0-1.5-.7-1.5-1.5V9.5C3 8.7 3.7 8 4.5 8z" /><circle cx="12" cy="13.6" r="3.4" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  moon: <path d="M20 14.6A8.2 8.2 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z" />,
  measure: <><path d="M3.5 16.6 16.6 3.5l3.9 3.9L7.4 20.5z" /><path d="m7.5 12.5 1.8 1.8M10.5 9.5l1.8 1.8M13.5 6.5l1.8 1.8" /></>,
  heat: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.2" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.2" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.2" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.2" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  up: <path d="m6 15 6-6 6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  turnLeft: <><path d="M4 4.5v5.5h5.5" /><path d="M4.8 10a8 8 0 1 1 1.4 7.6" /></>,
  turnRight: <><path d="M20 4.5v5.5h-5.5" /><path d="M19.2 10a8 8 0 1 0-1.4 7.6" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden focusable="false">
      {PATHS[name]}
    </svg>
  );
}
