"use client";

import { Chip, classNames } from "@/ui";
import { CARD, CARD_NOTE, CARD_TITLE } from "../ui/look";

/** The styles a family can try on, in the words the app uses for them. */
export const STYLE_CHOICES: { id: string; label: string }[] = [
  { id: "modern", label: "Modern" },
  { id: "warm-minimal", label: "Warm minimal" },
  { id: "classic", label: "Classic" },
  { id: "mediterranean", label: "Mediterranean" },
  { id: "industrial", label: "Industrial" },
  { id: "contemporary-dark", label: "Contemporary dark" },
];

interface Props { current: string; preview: string | null; onPreview: (style: string | null) => void }

/**
 * Try another style on the same plan, live, without changing the plan itself. Slim, so the house in
 * the middle of the view stays in sight while the styles are tried on.
 */
export function StylePicker({ current, preview, onPreview }: Props) {
  const shown = preview ?? current;
  return (
    <div role="group" aria-label="Preview a style" className={classNames(CARD, "w-44 p-3")}>
      <p className={CARD_TITLE}>Try a style</p>
      <p className={classNames(CARD_NOTE, "mt-0.5")}>Preview only.</p>
      <div className="mt-2 flex flex-col gap-1">
        {STYLE_CHOICES.map((style) => (
          <Chip key={style.id} selected={shown === style.id} className="min-h-8! py-1! text-left text-[13px]!"
            onClick={() => onPreview(style.id === current ? null : style.id)}>
            {style.label}{style.id === current ? " (yours)" : ""}
          </Chip>
        ))}
      </div>
    </div>
  );
}
