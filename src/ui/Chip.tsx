import type { ButtonHTMLAttributes } from "react";
import { classNames } from "./classNames";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> { selected?: boolean; onNavy?: boolean }

/** A small choice. Pass "selected" when it works as a toggle. */
export function Chip({ selected, onNavy, className, type = "button", ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={classNames(
        "min-h-10 min-w-10 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-500 disabled:opacity-50",
        selected ? "border-navy-500 bg-navy-500 text-white" : onNavy ? "border-white/25 bg-navy-900/40 text-white backdrop-blur-sm enabled:hover:border-white/70"
          : "border-transparent bg-sand-100 text-navy-900 enabled:hover:bg-sand-200",
        className,
      )}
      {...rest}
    />
  );
}
