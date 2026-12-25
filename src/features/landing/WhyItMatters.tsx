import Image from "next/image";
import { classNames } from "@/ui";
import livingRoom from "@/ui/photos/living-room.jpg";
import { Reveal } from "./Reveal";
import { HEADING } from "./styles";
import { Tag } from "./Tag";

export function WhyItMatters() {
  return (
    <section className="grid bg-navy-900 text-white lg:min-h-[42.5rem] lg:grid-cols-[7fr_6fr]">
      <Reveal variant="wipe" className="relative h-80 overflow-hidden sm:h-[28rem] lg:h-auto">
        <Image src={livingRoom} alt="A living room with a sofa beside a large window" fill sizes="(max-width: 1024px) 100vw, 54vw" placeholder="blur" className="object-cover object-[46%_60%]" />
      </Reveal>
      <Reveal delay={0.15} className="flex flex-col items-start justify-center px-5 py-16 sm:px-8 lg:px-[5.8vw]">
        <Tag onDark>Why it matters</Tag>
        <h2 className={classNames(HEADING, "mt-7")}>A house is not<br />only walls.</h2>
        <p className="mt-6 max-w-[27.5rem] text-lg leading-[1.6] sm:text-[19px] text-navy-100">
          It is who sits where, who sees whom, and where the light falls. Those are easy to change on a plan, and hard to change in concrete.
        </p>
      </Reveal>
    </section>
  );
}
