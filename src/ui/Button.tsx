import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { classNames } from "./classNames";

/** Use "primary" once per screen (see docs/BRAND.md). */
export type ButtonVariant = "primary" | "navy" | "outline" | "onNavy" | "quiet";
type ButtonSize = "small" | "medium";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-700 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-sand-500 text-navy-900 enabled:hover:bg-sand-400",
  navy: "bg-navy-500 text-white enabled:hover:bg-navy-700",
  outline: "border border-navy-100 bg-white text-navy-500 enabled:hover:border-navy-400",
  onNavy: "border border-navy-300 text-white hover:bg-navy-700",
  quiet: "text-navy-500 underline-offset-4 enabled:hover:underline",
};

const SIZES: Record<ButtonSize, string> = {
  small: "min-h-9 px-3 py-1.5 text-sm",
  medium: "min-h-11 px-5 py-2.5",
};

interface StyleProps { variant?: ButtonVariant; size?: ButtonSize }

const styleOf = ({ variant = "outline", size = "medium" }: StyleProps, className?: string) =>
  classNames(BASE, VARIANTS[variant], SIZES[size], className);

export function Button({ variant, size, className, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & StyleProps) {
  return <button type={type} className={styleOf({ variant, size }, className)} {...rest} />;
}

interface ButtonLinkProps extends StyleProps { href: string; className?: string; children: ReactNode }

export function ButtonLink({ href, variant, size, className, children }: ButtonLinkProps) {
  const hover = variant === "primary" && "hover:bg-sand-400";
  return <Link href={href} className={classNames(styleOf({ variant, size }, className), hover)}>{children}</Link>;
}
