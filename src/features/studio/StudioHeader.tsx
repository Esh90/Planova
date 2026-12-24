import Link from "next/link";
import { classNames, Icon, Logo } from "@/ui";
import { STEPS, type StepId } from "./steps";

interface StudioHeaderProps {
  step: StepId;
  isAvailable: (step: StepId) => boolean;
  onStep: (step: StepId) => void;
}

export function StudioHeader({ step, isAvailable, onStep }: StudioHeaderProps) {
  const current = STEPS.findIndex(({ id }) => id === step);
  return (
    <header className="flex h-18 shrink-0 items-center justify-between gap-4 bg-navy-900 px-4 text-white lg:px-7">
      <Link href="/" aria-label="Planova home" className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sand-500">
        <span className="hidden md:block"><Logo onNavy height={50} priority /></span>
        <span className="md:hidden"><Logo variant="mark" onNavy height={38} priority /></span>
      </Link>
      <nav aria-label="Steps" className="h-full">
        <ol className="flex h-full items-stretch gap-1 text-sm sm:gap-5">
          {STEPS.map(({ id, label }, index) => {
            const done = index < current && isAvailable(id);
            return (
              <li key={id}>
                <button type="button" disabled={!isAvailable(id)} aria-current={index === current ? "step" : undefined} onClick={() => onStep(id)}
                  className={classNames(
                    "flex h-full items-center gap-2 border-b-2 border-t-2 border-t-transparent px-1.5 font-medium transition-colors sm:px-1",
                    "focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sand-500 disabled:cursor-not-allowed disabled:text-navy-300",
                    index === current ? "border-b-sand-500 text-white" : "border-b-transparent text-navy-50 enabled:hover:text-white",
                  )}>
                  <span aria-hidden="true" className={classNames("hidden size-6 place-items-center rounded-full text-xs font-semibold sm:grid",
                    index === current ? "bg-sand-500 text-navy-900" : "border border-navy-400")}>
                    {done ? <Icon name="check" className="size-3.5" /> : index + 1}
                  </span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </header>
  );
}
