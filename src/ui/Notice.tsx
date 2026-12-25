import type { ReactNode } from "react";
import { classNames } from "./classNames";

/** A calm message about a limit or something that isn't available. Announced to screen readers. */
export function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="status" className={classNames("rounded-md bg-sand-100 px-3 py-2.5 text-sm text-navy-700", className)}>
      {children}
    </p>
  );
}
