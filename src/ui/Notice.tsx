import type { ReactNode } from "react";
import { classNames } from "./classNames";

/** A calm message about a limit or something that isn't available. Announced to screen readers. */
export function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="status" className={classNames("rounded-lg border border-sand-200 bg-sand-50 px-3 py-2 text-sm text-navy-700", className)}>
      {children}
    </p>
  );
}
