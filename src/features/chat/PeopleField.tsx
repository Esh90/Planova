"use client";

import { useState } from "react";
import type { Brief } from "@/core/contracts";
import { Button, Chip } from "@/ui";

type Person = Brief["people"][number];
const ROLE_NAMES: Record<Person["role"], string> = { parent: "Parent", elder: "Elder", adult: "Adult", child: "Child", helper: "Helper" };
const MAX_PEOPLE = 15;

export function PeopleField({ people, onChange }: { people: Person[]; onChange: (people: Person[]) => void }) {
  const [name, setName] = useState("");
  const [role, setRole] = useState<Person["role"]>("adult");
  const add = () => {
    onChange([...people, { name: name.trim() || ROLE_NAMES[role], role }]);
    setName("");
  };
  return (
    <fieldset>
      <legend className="font-semibold">Who will live here?</legend>
      {people.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {people.map((person, index) => (
            <Chip key={index} selected aria-label={`Remove ${person.name}`} onClick={() => onChange(people.filter((_, i) => i !== index))}>{person.name} ×</Chip>
          ))}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} aria-label="Name" placeholder="Name, such as Mother"
          className="min-w-0 flex-1 rounded-lg border border-navy-100 bg-white px-3 py-2" />
        <select value={role} onChange={(event) => setRole(event.target.value as Person["role"])} aria-label="Role"
          className="rounded-lg border border-navy-100 bg-white px-3 py-2">
          {Object.entries(ROLE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <Button onClick={add} disabled={people.length >= MAX_PEOPLE}>Add</Button>
      </div>
    </fieldset>
  );
}
