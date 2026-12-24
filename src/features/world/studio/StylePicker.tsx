"use client";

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

/** Try another style on the same plan, live, without changing the plan itself. */
export function StylePicker({ current, preview, onPreview }: Props) {
  const shown = preview ?? current;
  return (
    <div role="group" aria-label="Preview a style" className="w-48 rounded-xl bg-navy-900/85 p-2 text-sand-50 shadow-lg backdrop-blur">
      <p className="px-1 pb-1.5 text-[11px] text-sand-200">Preview only: your plan keeps its own style.</p>
      <div className="flex flex-col gap-1">
        {STYLE_CHOICES.map((style) => (
          <button key={style.id} type="button" aria-pressed={shown === style.id}
            onClick={() => onPreview(style.id === current ? null : style.id)}
            className={`rounded-lg px-2 py-1 text-left text-xs font-semibold ${shown === style.id ? "bg-sand-200 text-navy-900" : "hover:bg-navy-700"}`}>
            {style.label}{style.id === current ? " (yours)" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
