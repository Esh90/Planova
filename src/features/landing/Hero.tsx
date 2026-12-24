import { sampleHouse, sampleNeighbours } from "@/core/fixtures";
import { ButtonLink, Icon, Logo } from "@/ui";
import { Cutaway } from "./cutaway/Cutaway";
import { HeroModel } from "./HeroModel";
import { fixedSample, sampleResult } from "./sample";

const NAV_LINK = "rounded-sm py-2 text-navy-50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sand-500";

export function Hero() {
  const problem = sampleResult("guestPrivacy");
  const fixed = fixedSample();
  return (
    <section className="overflow-hidden bg-navy-500 text-white">
      <div className="mx-auto max-w-[84rem] px-5 sm:px-8 lg:px-12">
        <header className="relative z-10 flex items-center justify-between py-6">
          <Logo onNavy height={48} priority />
          <nav aria-label="Page" className="hidden gap-8 font-medium sm:flex">
            <a href="#tests" className={NAV_LINK}>Family tests</a>
            <a href="#how" className={NAV_LINK}>How it works</a>
          </nav>
        </header>
        <div className="grid items-center gap-12 pb-12 pt-8 lg:grid-cols-[minmax(0,10fr)_minmax(0,13fr)] lg:gap-10 lg:pb-16 lg:pt-4">
          <div className="relative z-10">
            <h1 className="text-balance text-[clamp(2.6rem,5vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
              Find the mistakes in your house before you build it.
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-navy-50">
              Choose your real plot and tell Planova about your family. Then walk through the house in 3D, between your
              real neighbours, and fix problems while they are still free to fix.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/studio" variant="primary" className="min-h-13 px-6">Start with my plot<Icon name="arrowRight" /></ButtonLink>
              <ButtonLink href="/studio?sample=1" variant="onNavy" className="min-h-13 px-6">Try a sample house</ButtonLink>
            </div>
            <p className="mt-5 text-sm text-navy-100">Free, with no account.</p>
          </div>
          <HeroModel
            before={{ test: problem, drawing: <Cutaway house={sampleHouse} neighbours={sampleNeighbours} test={problem} label="Cutaway of the sample house. The guest's route to the washroom goes through a bedroom." /> }}
            after={{ test: fixed.test, drawing: <Cutaway house={fixed.house} neighbours={sampleNeighbours} test={fixed.test} label="The same house with the fix. The guest reaches the washroom without entering a bedroom." /> }} />
        </div>
      </div>
    </section>
  );
}
