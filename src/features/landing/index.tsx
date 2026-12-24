import Image from "next/image";
import Link from "next/link";

/** Placeholder until the full landing page (A2) replaces it. */
export function Landing() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-8 bg-navy-500 p-6">
      <Image src="/brand/logo-full-on-navy.svg" alt="Planova. Speak your vision. Walk your home." width={480} height={122} priority unoptimized />
      <Link href="/studio" className="rounded-lg bg-sand-500 px-5 py-3 font-semibold text-navy-900">Open the studio</Link>
    </main>
  );
}
