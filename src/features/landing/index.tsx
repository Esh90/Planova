import { cookies } from "next/headers";
import { About } from "./About";
import { Checks } from "./Checks";
import { Ending } from "./Ending";
import { Hero } from "./Hero";
import { INTRO_SEEN } from "./content";
import { IntroCurtain } from "./IntroCurtain";
import { HowItWorks } from "./HowItWorks";
import { Questions } from "./Questions";
import { SmoothScroll } from "./SmoothScroll";
import { WhyItMatters } from "./WhyItMatters";
import "./motion.css";

/** The landing page. On a first visit in this browser session, it opens with the curtain. */
export async function Landing() {
  const firstVisit = !(await cookies()).has(INTRO_SEEN);
  return (
    <div id="top" data-intro={firstVisit ? "" : undefined} className="lp-page bg-page text-navy-950">
      {firstVisit && <IntroCurtain />}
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
