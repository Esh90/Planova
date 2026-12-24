import { About } from "./About";
import { Checks } from "./Checks";
import { Ending } from "./Ending";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { Questions } from "./Questions";
import { WhyItMatters } from "./WhyItMatters";

export function Landing() {
  return (
    <div id="top" className="bg-page text-navy-950">
      <Hero />
      <main>
        <About />
        <HowItWorks />
        <Checks />
        <WhyItMatters />
        <Questions />
      </main>
      <Ending />
    </div>
  );
}
