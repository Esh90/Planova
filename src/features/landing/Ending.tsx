import Image from "next/image";
import Link from "next/link";
import { ButtonLink, classNames, Icon } from "@/ui";
import houseAtDusk from "@/ui/photos/house-dusk.jpg";
import { LIMITS, PHOTO_CREDIT } from "./content";
import { ARROW_NUDGE, COLUMNS, FOCUS, WIDTH } from "./styles";
import { Reveal } from "./Reveal";
import { Tag } from "./Tag";

const CROSSES = ["left-[3%] top-14", "left-[14.5%] top-14", "left-[7%] top-42", "left-[18.5%] top-42", "right-[3%] top-14", "right-[14.5%] top-14", "right-[7%] top-42", "right-[18.5%] top-42"];
const LINKS = [
  { title: "Planova", links: [{ href: "#how", label: "How it works" }, { href: "#checks", label: "Checks" }, { href: "#questions", label: "Questions" }] },
  { title: "Start", links: [{ href: "/studio", label: "Find my plot" }, { href: "/studio?sample=1", label: "Open a sample home" }] },
];

/** The last invitation, which fades into the footer. */
export function Ending() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-navy-900 py-28 text-white lg:pb-40 lg:pt-37.5">
        <Image src={houseAtDusk} alt="" fill sizes="100vw" className="-z-20 object-cover object-[50%_62%]" />
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-navy-900 via-navy-900/60 via-45% to-navy-950" />
        {CROSSES.map((place) => (
          <svg key={place} viewBox="0 0 22 22" aria-hidden="true" className={classNames("absolute hidden size-5.5 stroke-navy-50/70 lg:block", place)}><path d="M11 0v22M0 11h22" /></svg>
        ))}
        {/* Lined up with the other sections: the name on the left, the invitation on the right. */}
        <div className={classNames(WIDTH, COLUMNS)}>
        <Reveal><Tag onDark>Get started</Tag></Reveal>
        <div>
        <Reveal>
        <h2 className="text-balance text-[clamp(2.75rem,5.8vw,5.25rem)] leading-[1.04] tracking-[-0.04em]">Ready to see your home?</h2>
        </Reveal>
        <Reveal delay={0.1}>
        <p className="mt-4.5 text-balance text-lg leading-[1.6] text-navy-100 lg:text-xl lg:leading-[1.6]">Bring your plot. Tell us about your family. We’ll draw the rest.</p>
        </Reveal>
        <Reveal delay={0.2} className="mt-10.5 flex flex-wrap gap-3">
          <ButtonLink href="/studio" variant="primary" className={classNames("min-h-13 px-7 text-[17px] lg:min-h-[3.7rem]", ARROW_NUDGE)}>Start with your plot<Icon name="arrowRight" /></ButtonLink>
          <ButtonLink href="/studio?sample=1" variant="onNavy" className="min-h-13 px-7 text-[17px] lg:min-h-[3.7rem]">Open a sample home</ButtonLink>
        </Reveal>
        </div>
        </div>
      </section>
      <footer className="bg-navy-950 pb-12 pt-18 text-navy-50">
        <div className={WIDTH}>
          <Reveal variant="fade" className="grid grid-cols-2 gap-10 lg:grid-cols-[4fr_2fr_2fr]">
            <p className="col-span-2 text-[2.125rem] leading-[1.15] tracking-[-0.03em] lg:col-span-1">See it first.<br />Then build.</p>
            {LINKS.map(({ title, links }) => (
              <nav key={title} aria-label={title}>
                <p className="text-navy-300">{title}</p>
                <ul className="mt-2">
                  {links.map(({ href, label }) => <li key={href}><Link href={href} className={classNames("inline-block rounded-sm py-1.5 transition-colors duration-300 hover:text-sand-500", FOCUS)}>{label}</Link></li>)}
                </ul>
              </nav>
            ))}
          </Reveal>
          <p className="mt-14 border-t border-white/10 pt-6 text-sm leading-relaxed text-navy-300">{LIMITS} {PHOTO_CREDIT}</p>
        </div>
      </footer>
    </>
  );
}
