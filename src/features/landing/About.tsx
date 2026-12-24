import { classNames } from "@/ui";
import { LitText } from "./LitText";
import { Reveal } from "./Reveal";
import { COLUMNS, HEADING, WIDTH } from "./styles";
import { Tag } from "./Tag";

export function About() {
  return (
    <section className="relative bg-page py-24 lg:pb-42.5 lg:pt-40">
      <div className={classNames(WIDTH, COLUMNS)}>
        <Reveal>
          <Tag>About Planova</Tag>
          <h2 className={classNames(HEADING, "mt-6.5 text-navy-950")}>Easier to fix<br />on paper.</h2>
        </Reveal>
        <div>
          <LitText className="text-balance text-[clamp(1.625rem,2.8vw,2.5rem)] leading-[1.24] tracking-[-0.028em] lg:-mt-2">
            It’s easy to look at a floor plan and miss that guests will have to cross a bedroom to reach the washroom, that the neighbour’s window looks straight into yours, or that the car won’t fit in the porch.
          </LitText>
          <div className="mt-12 grid gap-6 text-balance text-lg leading-[1.6] sm:text-[19px] text-navy-400 sm:grid-cols-2 sm:gap-11 lg:mt-18">
            <Reveal as="p">We made Planova for families building on a small city plot. Show us where it is, tell us who you live with, and we’ll draw a floor plan you can talk over at home.</Reveal>
            <Reveal as="p" delay={0.12}>Then we measure it. If something doesn’t work, you’ll see exactly where, and we only suggest a fix after testing that it solves the problem.</Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
