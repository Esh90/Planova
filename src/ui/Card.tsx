import type { HTMLAttributes } from "react";
import { classNames } from "./classNames";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={classNames("rounded-xl border border-navy-100 bg-white p-4", className)} {...rest} />;
}
