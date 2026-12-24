import Link from "next/link";
import { classNames, Icon } from "@/ui";
import { BACK, type StepId } from "./steps";

interface StudioHeaderProps { step: keyof typeof BACK; onStep: (step: StepId) => void }

const LINK = "flex items-center gap-1.5 rounded-sm hover:text-sand-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";

/** Plain links, like the top of the landing page. Each step has its own button to go on, so this one only leads back. */
export function StudioHeader({ step, onStep }: StudioHeaderProps) {
  const { to, label } = BACK[step];
  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-4 px-4 text-[15px] font-medium text-navy-950 lg:h-15 lg:px-7">
      <button type="button" onClick={() => onStep(to)} className={LINK}><Icon name="arrowLeft" className="size-4" />{label}</button>
      <p className="flex items-center gap-3">
        <Link href="/" className={LINK}>Home</Link>
        <span aria-hidden="true" className="max-lg:hidden">·</span>
        <Link href="/studio?sample=1" className={classNames(LINK, "max-lg:hidden")}>Open a sample home<Icon name="arrowUpRight" className="size-4" /></Link>
      </p>
    </header>
  );
}
