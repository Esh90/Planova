import { ButtonLink, Icon, Logo } from "@/ui";
import { LIMITS, STEPS } from "./content";
import { landingScenes } from "./scenes";
import { Street } from "./street/Street";

const WRAP = "px-5 sm:px-8 lg:px-12";
const NAV_LINK = "rounded-sm py-2 hover:text-sand-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sand-500";
const HUGE = "text-balance text-[clamp(2.75rem,7.4vw,7.5rem)] font-semibold leading-[0.9] tracking-[-0.035em] font-stretch-[78%]";

export function Landing() {
  return (
    <main className="text-navy-900">
      <Street scenes={landingScenes()}>
        <header className={`${WRAP} absolute inset-x-0 top-0 z-10 flex items-center justify-between py-6`}>
          <Logo onNavy height={46} priority />
          <nav aria-label="Page" className="hidden gap-8 font-medium sm:flex">
            <a href="#guest" className={NAV_LINK}>What it finds</a>
            <a href="#how" className={NAV_LINK}>How it works</a>
          </nav>
        </header>
      </Street>

      <section className={`${WRAP} relative bg-page py-24 lg:py-36`}>
        <h2 className={HUGE}>AI suggests. Geometry proves.</h2>
        <div className="mt-12 grid gap-8 text-lg leading-relaxed text-navy-700 md:grid-cols-2 lg:ml-[33%] lg:mt-20 lg:gap-16">
          <p>AI listens to you and turns the conversation into a clear list of what your family needs. It doesn&apos;t decide a test result.</p>
          <p>Every problem is measured on your floor plan. A fix appears only after all the tests run again: the problem must be gone, and nothing else may get worse.</p>
        </div>
      </section>

      <section id="how" className={`${WRAP} relative bg-page pb-24 lg:pb-36`}>
        <h2 className="sr-only">How it works</h2>
        <ol>
          {STEPS.map((step) => (
            <li key={step.title} className="grid items-baseline gap-x-16 gap-y-3 border-t border-navy-900 py-7 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:py-9">
              <h3 className="text-[clamp(2rem,4.6vw,4.25rem)] font-semibold leading-none tracking-[-0.03em] font-stretch-[82%]">{step.title}</h3>
              <p className="max-w-[46ch] leading-relaxed text-navy-400">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className={`${WRAP} relative bg-navy-900 pb-10 pt-20 text-navy-100 lg:pt-28`}>
        <div className="flex flex-col items-start gap-10 lg:flex-row lg:items-end lg:justify-between">
          <p className={`${HUGE} max-w-[12ch] text-white`}>Which plot is yours?</p>
          <ButtonLink href="/studio" variant="onNavy" className="min-h-14 px-7 text-lg">Find it on the map<Icon name="arrowRight" /></ButtonLink>
        </div>
        <div className="mt-20 grid gap-8 border-t border-navy-700 pt-8 text-sm leading-relaxed md:grid-cols-[1fr_3fr]">
          <Logo onNavy height={40} />
          <ul className="grid gap-6 md:grid-cols-3" aria-label="What Planova can't tell you">
            {LIMITS.map((limit) => <li key={limit}>{limit}</li>)}
          </ul>
        </div>
      </footer>
    </main>
  );
}
