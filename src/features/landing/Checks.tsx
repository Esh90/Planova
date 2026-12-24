"use client";

import { useState } from "react";
import { classNames, Icon, type IconName } from "@/ui";
import { type CheckId, HouseDrawing } from "./HouseDrawing";
import { COLUMNS, FOCUS, HEADING, WIDTH } from "./styles";
import { Tag } from "./Tag";

const CHECKS: { id: CheckId; icon: IconName; name: string; question: string }[] = [
  { id: "parking", icon: "car", name: "Parking", question: "Does your car really fit?" },
  { id: "guests", icon: "door", name: "Guest privacy", question: "Where does a guest walk?" },
  { id: "neighbours", icon: "eye", name: "Neighbours’ view", question: "Who can see inside?" },
];
const FADED_EDGES = "[mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent),linear-gradient(transparent,#000_12%,#000_96%,transparent)] [mask-composite:intersect]";

/** The three checks. Choosing one shows it on the drawing. */
export function Checks() {
  const [shown, setShown] = useState<CheckId>("guests");
  return (
    <section id="checks" className="overflow-hidden bg-page py-24 text-navy-950 lg:py-36">
      {/* The same two columns as "How it works": the section name on the left, the words on the right. */}
      <div className={classNames(WIDTH, COLUMNS)}>
        <div><Tag>What we check</Tag></div>
        <div>
          <h2 className={HEADING}>A beautiful plan can still be wrong.</h2>
          <p className="mt-5 max-w-[37.5rem] text-lg leading-[1.6] text-navy-400 sm:text-[19px]">Planova measures your floor plan the way your family will live in it, and shows you what it finds.</p>
        </div>
      </div>
      <HouseDrawing check={shown} withNotes className={classNames("left-1/2 mt-2 w-[132vw] max-w-[100rem] -translate-x-1/2 sm:w-[130vw] lg:w-full", FADED_EDGES)} />
      <div className={classNames(WIDTH, "relative mt-6 grid gap-3 lg:mt-0 lg:grid-cols-3 lg:gap-5")} role="group" aria-label="Choose a check">
        {CHECKS.map(({ id, icon, name, question }) => {
          const active = id === shown;
          return (
            <button key={id} type="button" aria-pressed={active} onClick={() => setShown(id)}
              className={classNames("flex items-center gap-5 rounded-full border-[1.5px] p-3 text-left transition-colors duration-300 lg:gap-6 lg:p-5", FOCUS,
                active ? "border-navy-700 bg-navy-700 text-white" : "border-navy-300/70 text-navy-400 hover:border-navy-700 hover:text-navy-950")}>
              <span className={classNames("grid size-14 shrink-0 place-items-center rounded-full border-[1.5px] lg:size-20", active ? "border-sand-500 text-sand-500" : "border-navy-300/70")}><Icon name={icon} className="size-7 lg:size-8" /></span>
              <span className="text-xl leading-tight lg:text-[1.375rem]">{name}<span className="mt-1 block text-base">{question}</span></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
