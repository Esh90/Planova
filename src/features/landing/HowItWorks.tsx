import type { ReactNode } from "react";
import { classNames } from "@/ui";
import { ChatPicture, StreetPicture } from "./StepPictures";
import { HouseDrawing } from "./HouseDrawing";
import { Reveal } from "./Reveal";
import { COLUMNS, HEADING, WIDTH } from "./styles";
import { Tag } from "./Tag";

const STEPS: { title: string; text: string; picture: ReactNode }[] = [
  { title: "Place your plot", text: "Find your street on the satellite map. Your neighbours appear around you.", picture: <StreetPicture /> },
  { title: "Talk about your family", text: "Speak or type. Planova asks one question at a time and draws your plan.", picture: <ChatPicture /> },
  {
    title: "Walk through it", text: "Step inside in 3D and ask for a change in your own words.",
    picture: <div className="relative h-full overflow-hidden bg-page"><HouseDrawing check="guests" className="absolute! left-1/2 top-1/2 h-[135%] -translate-x-1/2 -translate-y-[47%]" /></div>,
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="bg-navy-800 py-24 text-white lg:py-36">
      <div className={WIDTH}>
        <div className={COLUMNS}>
          <Reveal><Tag onDark>How it works</Tag></Reveal>
          <Reveal delay={0.08}>
            <h2 className={HEADING}>From your street<br />to your front door.</h2>
            <p className="mt-5 max-w-[32.5rem] text-lg leading-[1.6] text-navy-100 sm:text-[19px]">Three steps, in plain words. You can go back and change anything.</p>
          </Reveal>
        </div>
        <ol className="mt-14 grid gap-5 lg:mt-20 lg:grid-cols-3">
          {STEPS.map(({ title, text, picture }, index) => (
            <Reveal as="li" key={title} delay={index * 0.13} className="group">
              {/* The card lifts a little under the pointer, and its picture leans in. */}
              <div className="h-full rounded-3xl border border-white/10 bg-navy-700 p-3.5 pb-9 transition-[translate,border-color,box-shadow] duration-500 ease-out group-hover:-translate-y-1.5 group-hover:border-white/25 group-hover:shadow-2xl motion-reduce:transition-none">
              <div aria-hidden="true" className="h-58 overflow-hidden rounded-[0.875rem] bg-navy-800">
                <div className="size-full transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none">{picture}</div>
              </div>
              <div className="px-4 pt-7">
                <p aria-hidden="true" className="text-[17px] text-sand-500">{index + 1}</p>
                <h3 className={classNames("mt-2 text-[1.75rem] leading-[1.15] lg:text-[1.875rem] tracking-[-0.02em]")}>{title}</h3>
                <p className="mt-2.5 text-[17px] leading-[1.6] sm:text-lg text-navy-100">{text}</p>
              </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
