import type { Brief } from "@/core/contracts";
import { classNames } from "@/ui";
import { settledFacts } from "./briefFacts";

const ARRIVE = "transition-all duration-700 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none";

/** Everything Planova has understood. New facts slide in as the family talks, and assumptions are marked. */
export function BriefPanel({ brief }: { brief: Brief }) {
  const facts = settledFacts(brief);
  const known = facts.filter(({ assumed }) => !assumed).length + (brief.people.length ? 1 : 0);
  const total = facts.length + 1;
  return (
    <div>
      <div className="flex items-center gap-3 text-sm font-medium text-navy-700">
        <div aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy-100">
          <div className="h-full origin-left rounded-full bg-navy-500 transition-transform duration-700" style={{ transform: `scaleX(${known / total})` }} />
        </div>
        <span className="tabular-nums">{known} of {total} told</span>
      </div>
      <div className="mt-6">
        <h2 className="text-base font-semibold text-navy-900">Your family</h2>
        {brief.people.length === 0 ? <p className="mt-1 text-navy-500">Nobody added yet</p> : (
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-3">
            {brief.people.map(({ name }, index) => (
              <li key={`${name}-${index}`} className={classNames("flex w-14 flex-col items-center gap-1.5 text-center text-[13px] font-medium leading-tight text-navy-900", ARRIVE)}>
                <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-navy-500 text-lg font-medium text-white">{name.charAt(0).toUpperCase()}</span>
                <span className="w-full break-words">{name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <dl className="mt-6 divide-y divide-navy-50 border-y border-navy-50 text-base">
        {facts.map(({ key, label, value, assumed }) => (
          <div key={key} className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-navy-500">{label}</dt>
            <dd key={`${value}-${assumed}`} className={classNames("text-right", ARRIVE, assumed ? "text-navy-700" : "font-semibold text-navy-900")}>
              {value}{assumed && <span className="ml-2 rounded-sm bg-sand-200 px-1.5 py-0.5 text-[13px] text-navy-700">assumed</span>}
            </dd>
          </div>
        ))}
      </dl>
      {brief.mustHaves.length > 0 && (
        <div className="mt-6">
          <h2 className="text-base font-semibold text-navy-900">Important to you</h2>
          <ul className="mt-1 list-disc pl-5">{brief.mustHaves.map((item) => <li key={item} className={ARRIVE}>{item}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
