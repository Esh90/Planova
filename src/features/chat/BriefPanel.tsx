import type { Brief } from "@/core/contracts";
import { settledFacts } from "./briefFacts";

/** Everything Planova has understood, with assumptions marked. */
export function BriefPanel({ brief }: { brief: Brief }) {
  return (
    <dl className="divide-y divide-navy-50 border-y border-navy-50 text-sm">
        <div className="py-2.5">
          <dt className="text-navy-400">Family</dt>
          <dd className="mt-0.5 font-medium text-navy-900">{brief.people.map(({ name }) => name).join(", ") || "Nobody added yet"}</dd>
        </div>
        {settledFacts(brief).map(({ key, label, value, assumed }) => (
          <div key={key} className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-navy-400">{label}</dt>
            <dd className={assumed ? "text-right text-navy-400" : "text-right font-medium text-navy-900"}>
              {value}{assumed && <span className="ml-2 rounded-sm bg-sand-100 px-1.5 py-0.5 text-xs text-sand-900">assumed</span>}
            </dd>
          </div>
        ))}
        {brief.mustHaves.length > 0 && (
          <div className="py-2">
            <dt className="text-navy-400">Important to you</dt>
            <dd><ul className="list-disc pl-5 font-medium">{brief.mustHaves.map((item) => <li key={item}>{item}</li>)}</ul></dd>
          </div>
        )}
    </dl>
  );
}
