import Link from "next/link";
import { classNames, Logo } from "@/ui";
import { STEPS, type StepId } from "./steps";

interface StudioHeaderProps {
  step: StepId;
  isAvailable: (step: StepId) => boolean;
  onStep: (step: StepId) => void;
}

export function StudioHeader({ step, isAvailable, onStep }: StudioHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 bg-navy-500 px-4 py-2 text-white">
      <Link href="/" aria-label="Planova home" className="shrink-0">
        <span className="hidden sm:block"><Logo onNavy height={40} /></span>
        <span className="sm:hidden"><Logo variant="mark" onNavy height={34} /></span>
      </Link>
      <nav aria-label="Steps">
        <ol className="flex gap-1 text-sm">
          {STEPS.map(({ id, label }) => (
            <li key={id}>
              <button type="button" disabled={!isAvailable(id)} aria-current={id === step ? "step" : undefined} onClick={() => onStep(id)}
                className={classNames("min-h-9 rounded-md px-2.5 py-1 font-medium disabled:text-navy-300 sm:px-3",
                  id === step ? "bg-white text-navy-500" : "enabled:hover:bg-navy-700")}>{label}</button>
            </li>
          ))}
        </ol>
      </nav>
    </header>
  );
}
