import { classNames } from "@/ui";

const DOTS = [4, 8, 12];

/** The small name of a section. */
export function Tag({ children, onDark = false }: { children: string; onDark?: boolean }) {
  return (
    <p className={classNames("inline-flex items-center gap-2.5 rounded-lg border px-3.5 py-2 text-sm", onDark ? "border-white/15 bg-white/5 text-navy-50" : "border-navy-100 bg-sand-50/60 text-navy-700")}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-current">
        {DOTS.flatMap((x) => DOTS.map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.25} />))}
      </svg>
      {children}
    </p>
  );
}
