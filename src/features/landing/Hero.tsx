import { Pinyon_Script } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { ButtonLink, classNames, Icon } from "@/ui";
import houseAtDusk from "@/ui/photos/house-dusk.jpg";
import roof from "./pictures/roof.webp";
import { FOCUS } from "./styles";

const script = Pinyon_Script({ weight: "400", subsets: ["latin"], display: "swap" });

const PAGES = [{ href: "#how", label: "How it works" }, { href: "#checks", label: "Checks" }, { href: "#questions", label: "Questions" }];
const PILL = `rounded-full border px-3.5 py-2 text-[13px] sm:px-5 sm:py-2.5 sm:text-sm ${FOCUS}`;

/**
 * The photograph always fills the screen from the top, `--scene` tall and one and a half times as wide.
 * The name is placed on the same scale, so its feet stand behind the roof on every screen.
 */
const SCENE = "[--hero:max(100svh,38rem,50vw)] [--scene:max(var(--hero),66.667vw)] [--letter:19.7vw] h-(--hero)";

export function Hero() {
  return (
    <header className={classNames("relative isolate overflow-hidden bg-navy-950 text-white", SCENE)}>
      <h1 className="sr-only">Planova: see your home on its street before you build it</h1>
      <div className="absolute left-1/2 -top-1.5 -z-30 h-(--scene) w-[calc(var(--scene)*1.5)] -translate-x-1/2">
        <Image src={houseAtDusk} alt="A brick house at dusk with its lights on" fill sizes="(orientation: portrait) 150svh, 100vw" placeholder="blur" preload />
      </div>
      <div className="absolute inset-0 -z-20 bg-linear-to-b from-navy-950/60 to-transparent to-25%" />
      <p aria-hidden="true" className="absolute inset-x-0 top-[calc(var(--scene)*0.45-var(--letter)*0.868-5px)] -z-10 bg-linear-to-b from-sand-50 from-20% to-navy-300 to-85% bg-clip-text text-center text-(length:--letter) font-medium leading-none tracking-[0.012em] text-transparent">
        PLANOVA
      </p>
      {/* The roof once more, in front of the name. */}
      <div aria-hidden="true" className="absolute left-1/2 -top-1.5 -z-10 h-(--scene) w-[calc(var(--scene)*1.5)] -translate-x-1/2">
        <Image src={roof} alt="" sizes="75vw" preload className="absolute left-[32.222%] top-[41.875%] h-[18.125%] w-[47.882%] max-w-none" />
      </div>
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-navy-950/90 to-transparent to-45%" />
      <p aria-hidden="true" className={classNames(script.className, "absolute left-[62.8vw] top-[calc(var(--scene)*0.45-3.4vw-5px)] text-[17.4vw] leading-none")}>home</p>

      <div className="flex items-center justify-between px-5 pt-6 sm:px-8 lg:px-[3.6vw] lg:pt-9.5">
        <nav aria-label="Page" className="flex gap-2 sm:gap-2.5">
          <a href="#top" aria-current="page" className={classNames(PILL, "hidden border-navy-50 bg-navy-50 text-navy-950 sm:block")}>Home</a>
          {PAGES.map(({ href, label }) => <a key={href} href={href} className={classNames(PILL, "border-white/25 transition-colors hover:border-white")}>{label}</a>)}
        </nav>
        <p className="hidden items-center gap-3 text-[15px] lg:flex">
          <Link href="/studio" className={classNames("rounded-sm hover:text-sand-500", FOCUS)}>Find my plot</Link>
          <span aria-hidden="true">·</span>
          <Link href="/studio?sample=1" className={classNames("flex items-center gap-1 rounded-sm hover:text-sand-500", FOCUS)}>Open a sample home<Icon name="arrowUpRight" className="size-4" /></Link>
        </p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-5 px-5 pb-7 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-[6.67vw] lg:pb-16">
        <p className="max-w-[29.75rem] text-pretty rounded-[1.25rem] border border-white/15 bg-navy-800/75 px-6 py-5 text-lg leading-snug backdrop-blur-md lg:px-8 lg:py-7 lg:text-[1.3125rem] lg:leading-[1.45]">
          Put your plot on its real street. Tell Planova how your family lives. Then walk through your home before it is built.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/studio" variant="primary" className="min-h-13 px-7 text-[17px] lg:min-h-[3.7rem] lg:order-2">Start with your plot<Icon name="arrowRight" /></ButtonLink>
          <ButtonLink href="/studio?sample=1" variant="onNavy" className="min-h-13 px-7 text-[17px] lg:min-h-[3.7rem]">Open a sample home</ButtonLink>
        </div>
      </div>
    </header>
  );
}
