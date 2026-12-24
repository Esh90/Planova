import type { CSSProperties } from "react";

const PLOTS = "M20 74l62-7 8 74-62 7zM96 65l62-7 8 74-62 7zM248 48l62-7 8 74-62 7zM324 40l62-7 8 74-62 7zM10-20l66-7 8 72-66 7zM92-28l66-7 8 72-66 7zM174-37l66-7 8 72-66 7zM256-46l66-7 8 72-66 7zM338-54l66-7 8 72-66 7z";
const VOICE = [8, 14, 24, 16, 32, 22, 38, 26, 12, 30, 20, 34, 14, 24, 10, 18, 8];

/** A street from above with one plot chosen. */
export function StreetPicture() {
  return (
    <svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" className="size-full fill-none stroke-navy-300/70" strokeWidth={1.2}>
      <path d="M-10 172L410 128M-10 206L410 162" />
      <path d="M-10 189L410 145" strokeDasharray="14 12" />
      <path d={PLOTS} className="fill-navy-500/60" />
      <path d="M172 57l62-7 8 74-62 7z" className="fill-sand-500 stroke-sand-50" strokeWidth={2} />
      <g className="lp-bob">
        <path d="M207 100s14-12 14-22a14 14 0 0 0-28 0c0 10 14 22 14 22z" className="fill-navy-900 stroke-none" />
        <circle cx={207} cy={78} r={4.5} className="fill-sand-500 stroke-none" />
      </g>
    </svg>
  );
}

/** A short piece of a conversation, spoken. */
export function ChatPicture() {
  return (
    <div className="flex h-full flex-col items-start gap-2.5 p-5 text-[15px] text-navy-50">
      <p>Who will live in the house?</p>
      <p className="self-end rounded-2xl rounded-br bg-sand-500 px-4 py-2 text-navy-950">My parents, my sister and me.</p>
      <p>Do guests visit you often?</p>
      <div className="mx-auto mt-auto flex h-11 items-center gap-[5px]">
        {VOICE.map((height, index) => <span key={index} style={{ height, "--lp-delay": `${(index % 6) * -0.21}s` } as CSSProperties} className="lp-wave w-1 rounded bg-sand-500" />)}
      </div>
    </div>
  );
}
