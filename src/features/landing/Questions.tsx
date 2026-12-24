import { classNames, Icon } from "@/ui";
import { QUESTIONS } from "./content";
import { COLUMNS, FOCUS, HEADING, WIDTH } from "./styles";
import { Reveal } from "./Reveal";
import { Tag } from "./Tag";

export function Questions() {
  return (
    <section id="questions" className="bg-page py-24 text-navy-950 lg:py-36">
      <div className={classNames(WIDTH, COLUMNS, "gap-x-5")}>
        <Reveal>
          <Tag>Questions</Tag>
          <h2 className={classNames(HEADING, "mt-6 lg:text-[clamp(2.375rem,3.75vw,3.375rem)]")}>Good to know first.</h2>
          <p className="mt-4 text-lg sm:text-[19px] text-navy-400">Straight answers before you start.</p>
        </Reveal>
        <div className="space-y-3">
          {QUESTIONS.map(({ question, answer }, index) => (
            // The shared name lets the browser keep one answer open at a time.
            <Reveal key={question} delay={index * 0.07}>
            <details name="questions" open={index === 0} className="lp-details group rounded-[0.875rem] bg-sand-50/70 transition-colors duration-300 open:bg-sand-200/60 hover:bg-sand-200/40">
              <summary className={classNames("flex cursor-pointer list-none items-start gap-4 rounded-[0.875rem] px-5 py-5 text-lg sm:gap-0 sm:px-[1.875rem] sm:py-[1.625rem] group-open:pb-3 sm:group-open:pb-2 transition-[padding] duration-500 sm:text-[21px] sm:leading-[1.6] [&::-webkit-details-marker]:hidden", FOCUS)}>
                <span aria-hidden="true" className="text-navy-400 sm:w-16">0{index + 1}</span>
                <span className="flex-1">{question}</span>
                <Icon name="chevronDown" className="mt-1 text-navy-400 transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="pb-6 pl-14 pr-6 text-[17px] leading-[1.6] text-navy-400 sm:pb-[1.625rem] sm:pl-[5.875rem] sm:pr-15 sm:text-lg sm:leading-[1.6]">{answer}</p>
            </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
