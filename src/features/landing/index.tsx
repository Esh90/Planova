import { About } from "./About";
import { Checks } from "./Checks";
import { Ending } from "./Ending";
import { Hero } from "./Hero";
import { IntroCurtain } from "./IntroCurtain";
import { HowItWorks } from "./HowItWorks";
import { Questions } from "./Questions";
import { SmoothScroll } from "./SmoothScroll";
import { WhyItMatters } from "./WhyItMatters";
import "./motion.css";

/** The landing page. Every visit, in every tab and on every refresh, opens with the curtain. */
export function Landing() {
  return (
    <div id="top" data-intro="" className="lp-page bg-page text-navy-950">
      <IntroCurtain />
      <SmoothScroll />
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
