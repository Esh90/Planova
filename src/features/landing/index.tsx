import type { ReactNode } from "react";
import { Logo } from "@/ui";
import { FAMILY_TESTS, LIMITS, STEPS } from "./content";
import { Hero } from "./Hero";
import { CarDrawing, GuestDrawing, NeighbourDrawing } from "./TestDrawings";

const WRAP = "mx-auto max-w-[84rem] px-5 sm:px-8 lg:px-12";
const HEADING = "text-balance text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-[1.06] tracking-[-0.03em]";
const DRAWINGS: Record<(typeof FAMILY_TESTS)[number]["id"], ReactNode> = {
  guest: <GuestDrawing />, neighbour: <NeighbourDrawing />, car: <CarDrawing />,
};

export function Landing() {
  return (
    <main className="text-navy-900">
      <Hero />

      <section id="tests" className={`${WRAP} py-20 lg:py-28`}>
        <h2 className={`${HEADING} max-w-[18ch]`}>Tested for your family, not for an average one</h2>
        <div className="mt-12 grid gap-x-10 gap-y-14 md:grid-cols-3 lg:mt-16">
          {FAMILY_TESTS.map(({ id, question, method }) => (
            <article key={id}>
              <div className="overflow-hidden rounded-lg bg-sand-100">{DRAWINGS[id]}</div>
              <h3 className="mt-6 text-balance text-xl font-semibold leading-snug tracking-[-0.01em]">{question}</h3>
              <p className="mt-2 leading-relaxed text-navy-400">{method}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-sand-200">
        <div className={`${WRAP} grid gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20 lg:py-24`}>
          <h2 className={HEADING}>AI suggests.<br />Geometry proves.</h2>
          <div className="max-w-[58ch] space-y-5 text-lg leading-relaxed text-navy-700">
            <p>AI listens to you and turns the conversation into a clear list of what your family needs. It doesn&apos;t measure your rooms or decide a test result.</p>
            <p>Every problem is measured on your floor plan. A fix appears only after all the tests run again: the problem must be gone, and nothing else may get worse.</p>
          </div>
        </div>
      </section>

      <section id="how" className={`${WRAP} grid gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20 lg:py-28`}>
        <h2 className={HEADING}>From an empty plot to your front door</h2>
        <ol className="border-b border-navy-100">
          {STEPS.map((step, index) => (
            <li key={step.title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-y-2 border-t border-navy-100 py-7 md:grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1.3fr)]">
              <span aria-hidden="true" className="text-xl font-semibold text-sand-700">{index + 1}</span>
              <h3 className="text-xl font-semibold tracking-[-0.01em]">{step.title}</h3>
              <p className="col-start-2 leading-relaxed text-navy-400 md:col-start-3">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <footer className="bg-navy-900 text-navy-100">
        <div className={`${WRAP} grid gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20`}>
          <Logo onNavy height={48} />
          <div>
            <h2 className="font-semibold text-white">What Planova can&apos;t tell you</h2>
            <ul className="mt-4 grid gap-x-10 gap-y-4 text-sm leading-relaxed md:grid-cols-3">
              {LIMITS.map((limit) => <li key={limit}>{limit}</li>)}
            </ul>
          </div>
        </div>
      </footer>
    </main>
  );
}
