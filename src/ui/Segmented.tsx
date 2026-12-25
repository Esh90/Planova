import { classNames } from "./classNames";

interface SegmentedProps<T> {
  label: string;
  value: T | null;
  options: readonly { id: T; label: string; disabled?: boolean }[];
  onChange: (id: T) => void;
  className?: string;
}

/** One choice out of a few, shown side by side. */
export function Segmented<T extends string | number>({ label, value, options, onChange, className }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className={classNames("flex gap-0.5 rounded-lg bg-sand-100 p-1", className)}>
      {options.map((option) => (
        <button key={option.id} type="button" aria-pressed={option.id === value} disabled={option.disabled} onClick={() => onChange(option.id)}
          className={classNames(
            "min-h-9 flex-1 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:text-navy-300",
            "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-500",
            option.id === value ? "bg-white text-navy-900 shadow-sm" : "text-navy-400 enabled:hover:text-navy-900",
          )}>{option.label}</button>
      ))}
    </div>
  );
}
