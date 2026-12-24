import type { ReactNode } from "react";
import { classNames } from "@/ui";
import { ChatPicture, StreetPicture } from "./StepPictures";
import { HouseDrawing } from "./HouseDrawing";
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
          <div><Tag onDark>How it works</Tag></div>
          <div>
            <h2 className={HEADING}>From your street<br />to your front door.</h2>
            <p className="mt-5 max-w-[32.5rem] text-lg leading-[1.6] text-navy-100 sm:text-[19px]">Three steps, in plain words. You can go back and change anything.</p>
          </div>
        </div>
        <ol className="mt-14 grid gap-5 lg:mt-20 lg:grid-cols-3">
          {STEPS.map(({ title, text, picture }, index) => (
            <li key={title} className="rounded-3xl border border-white/10 bg-navy-700 p-3.5 pb-9">
              <div aria-hidden="true" className="h-58 overflow-hidden rounded-[0.875rem] bg-navy-800">{picture}</div>
              <div className="px-4 pt-7">
                <p aria-hidden="true" className="text-[17px] text-sand-500">{index + 1}</p>
                <h3 className={classNames("mt-2 text-[1.75rem] leading-[1.15] lg:text-[1.875rem] tracking-[-0.02em]")}>{title}</h3>
                <p className="mt-2.5 text-[17px] leading-[1.6] sm:text-lg text-navy-100">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
