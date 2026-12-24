import type { ButtonHTMLAttributes } from "react";
import { classNames } from "./classNames";

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> { selected?: boolean }

/** A small choice. Pass "selected" when it works as a toggle. */
export function Chip({ selected, className, type = "button", ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={classNames(
        "min-h-9 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-700 disabled:opacity-50",
        selected ? "border-navy-500 bg-navy-500 text-white" : "border-sand-200 bg-sand-100 text-navy-900 enabled:hover:border-sand-700",
        className,
      )}
      {...rest}
    />
  );
}
