import Image from "next/image";

interface LogoProps { variant?: "full" | "mark"; onNavy?: boolean; height: number; priority?: boolean }

/** Width divided by height of the original files, so the logo is never stretched. */
const RATIO = { full: 519 / 127, mark: 124 / 127 };

export function Logo({ variant = "full", onNavy = false, height, priority }: LogoProps) {
  return (
    <Image
      src={`/brand/logo-${variant}${onNavy ? "-on-navy" : ""}.svg`}
      alt={variant === "full" ? "Planova. Speak your vision. Walk your home." : "Planova"}
      width={Math.round(height * RATIO[variant])}
      height={height}
      priority={priority}
      unoptimized
    />
  );
}
