import { ButtonLink, Card, Logo } from "@/ui";
import { FAMILY_TESTS, LIMITS, STEPS } from "./content";
import { SamplePlanPreview } from "./SamplePlanPreview";

export function Landing() {
  return (
    <main>
      <section className="bg-navy-500 text-white">
        <div className="mx-auto max-w-6xl px-5 pb-14 pt-6 sm:px-8 lg:pb-20">
          <Logo onNavy height={56} priority />
          <div className="mt-10 grid items-center gap-10 lg:mt-14 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <h1 className="text-balance text-4xl font-bold leading-tight sm:text-5xl">
                Find the mistakes in your house before you build it.
              </h1>
              <p className="mt-5 max-w-prose text-lg text-navy-50">
                Choose your real plot and tell Planova about your family. Then walk through the house in 3D, between
                your real neighbours, and fix problems while they are still free to fix.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/studio" variant="primary">Start with my plot</ButtonLink>
                <ButtonLink href="/studio?sample=1" variant="onNavy">Try a sample house</ButtonLink>
              </div>
              <p className="mt-4 text-sm text-navy-100">Free, with no account. The sample house opens straight away.</p>
            </div>
            <SamplePlanPreview />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <h2 className="text-balance text-3xl font-bold">Tested for your family, not for an average one</h2>
        <p className="mt-3 max-w-prose text-navy-400">
          AI suggests. Geometry proves. Every problem is measured on your floor plan, and a fix is shown only after the
          same test runs again and passes.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {FAMILY_TESTS.map((test) => (
            <Card key={test.title} className="p-6">
              <h3 className="text-lg font-bold">{test.title}</h3>
              <p className="mt-2 font-medium text-navy-900">{test.question}</p>
              <p className="mt-2 text-navy-400">{test.method}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-sand-200 bg-sand-50">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <h2 className="text-3xl font-bold">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-t-2 border-sand-500 pt-4">
                <h3 className="font-bold">{index + 1}. {step.title}</h3>
                <p className="mt-1 text-navy-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <h2 className="font-bold">What Planova can&apos;t tell you</h2>
        <ul className="mt-3 max-w-prose list-disc space-y-1 pl-5 text-sm text-navy-400">
          {LIMITS.map((limit) => <li key={limit}>{limit}</li>)}
        </ul>
      </footer>
    </main>
  );
}
