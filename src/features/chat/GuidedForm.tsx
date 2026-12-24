"use client";

import type { ReactNode } from "react";
import { MAX_FLOORS, MAX_ROOMS_ASKED, type Brief, type CarModel } from "@/core/contracts";
import { Chip } from "@/ui";
import { CAR_NAMES, KITCHEN_NAMES, STYLE_NAMES } from "./briefFacts";
import { PeopleField } from "./PeopleField";

interface GuidedFormProps { brief: Brief; onChange: (update: Partial<Brief>) => void }

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

interface ChoiceProps<T> { label: string; value: T | undefined; options: readonly (readonly [T, string])[]; onPick: (value: T) => void }

function Choice<T extends string | number | boolean>({ label, value, options, onPick }: ChoiceProps<T>) {
  return (
    <Field label={label}>
      {options.map(([option, name]) => <Chip key={name} selected={value === option} onClick={() => onPick(option)}>{name}</Chip>)}
    </Field>
  );
}

const counts = (max: number) => Array.from({ length: max }, (_, index) => [index + 1, String(index + 1)] as const);
const named = <T extends string>(names: Record<T, string>) => Object.entries(names) as [T, string][];
const YES_NO = [[true, "Yes"], [false, "No"]] as const;
const CARS = named(CAR_NAMES).filter(([car]) => car !== "none");
const MAX_CARS = 3;

/** Fills the same brief as the chat, without any AI. */
export function GuidedForm({ brief, onChange }: GuidedFormProps) {
  const cars = brief.cars ?? [];
  const setCars = (next: CarModel[]) => onChange({ cars: next });
  return (
    <div className="space-y-6">
      <PeopleField people={brief.people} onChange={(people) => onChange({ people })} />
      <Choice label="Bedrooms" value={brief.bedrooms} options={counts(MAX_ROOMS_ASKED)} onPick={(bedrooms) => onChange({ bedrooms })} />
      <Choice label="Washrooms" value={brief.washrooms} options={counts(MAX_ROOMS_ASKED)} onPick={(washrooms) => onChange({ washrooms })} />
      <Choice label="Floors" value={brief.floors} options={counts(MAX_FLOORS)} onPick={(floors) => onChange({ floors })} />
      <Field label="Cars">
        {cars.map((car, index) => (
          <Chip key={index} selected aria-label={`Remove ${CAR_NAMES[car]}`} onClick={() => setCars(cars.filter((_, i) => i !== index))}>
            {CAR_NAMES[car]} ×
          </Chip>
        ))}
        {cars.length < MAX_CARS && CARS.map(([car, name]) => <Chip key={car} onClick={() => setCars([...cars, car])}>Add {name}</Chip>)}
        <Chip selected={brief.cars?.length === 0} onClick={() => setCars([])}>No car</Chip>
      </Field>
      <Choice label="Do guests visit often?" value={brief.guestsVisitOften} options={YES_NO} onPick={(guestsVisitOften) => onChange({ guestsVisitOften })} />
      <Choice label="Separate guest lounge?" value={brief.separateGuestLounge} options={YES_NO} onPick={(separateGuestLounge) => onChange({ separateGuestLounge })} />
      <Choice label="Kitchen" value={brief.kitchenStyle} options={named(KITCHEN_NAMES)} onPick={(kitchenStyle) => onChange({ kitchenStyle })} />
      <Choice label="Style" value={brief.style} options={named(STYLE_NAMES)} onPick={(style) => onChange({ style })} />
    </div>
  );
}
