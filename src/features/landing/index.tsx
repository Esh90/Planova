import { About } from "./About";
import { Checks } from "./Checks";
import { Ending } from "./Ending";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import { Questions } from "./Questions";
import { SmoothScroll } from "./SmoothScroll";
import { WhyItMatters } from "./WhyItMatters";
import "./motion.css";

export function Landing() {
  return (
    <div id="top" className="lp-page bg-page text-navy-950">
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
