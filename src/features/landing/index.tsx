import { ButtonLink, Icon, Logo } from "@/ui";
import { Cities } from "./Cities";
import { LIMITS } from "./content";
import { type Caption, Flight } from "./Flight";
import { Product } from "./Product";

const LINK = "rounded-sm py-2 transition-colors hover:text-sand-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sand-500";
const TITLE = "text-balance text-[clamp(1.875rem,3.2vw,2.75rem)] font-medium leading-[1.1] tracking-[-0.025em]";
const TEXT = "mt-3 max-w-[38ch] text-lg leading-relaxed text-navy-50";

const CAPTIONS: Caption[] = [
  {
    from: -1, to: 0.12,
    words: (
      <>
        <h1 className="max-w-[17ch] text-balance text-[clamp(2.375rem,4.2vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.03em]">See your home on its street before you build it.</h1>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href="/studio" variant="primary" className="min-h-12 px-5">Start with your plot<Icon name="arrowRight" /></ButtonLink>
          <ButtonLink href="/studio?sample=1" variant="onNavy" className="min-h-12 px-5">Open a sample home</ButtonLink>
        </div>
      </>
    ),
  },
  { from: 0.36, to: 0.58, words: <><h2 className={TITLE}>Real streets. Real neighbours.</h2><p className={TEXT}>Your design starts from the place itself.</p></> },
  { from: 0.84, to: 2, words: <><h2 className={TITLE}>Say this one is your plot.</h2><p className={TEXT}>25 × 45 ft (7.6 × 13.7 m), at its true size.</p></> },
];

export function Landing() {
  return (
    <main className="bg-page text-navy-900">
      <Flight captions={CAPTIONS}>
        <header className="absolute inset-x-0 top-0 z-10 flex h-18 items-center justify-between px-5 sm:px-8 lg:px-12">
          <Logo onNavy height={36} priority />
          <nav aria-label="Page" className="flex items-center gap-7 text-[15px] font-medium">
            <a href="#how" className={`${LINK} hidden sm:block`}>How it works</a>
            <a href="#start" className={LINK}>Find my plot</a>
          </nav>
        </header>
      </Flight>
      <Product />
      <Cities />
      <footer className="flex flex-col gap-6 bg-navy-900 px-5 py-10 text-sm leading-relaxed text-navy-100 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
        <Logo onNavy height={34} />
        <p className="max-w-[78ch]">{LIMITS}</p>
      </footer>
    </main>
  );
}
