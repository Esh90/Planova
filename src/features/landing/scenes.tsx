import type { TestResult } from "@/core/contracts";
import { StatusBadge } from "@/features/tests-ui/StatusBadge";
import { planToLngLat } from "@/features/map/geo";
import { ButtonLink, Icon } from "@/ui";
import { drawCar, drawFinding, drawPlotOnly, NOTHING } from "./street/drawing";
import { type Finding, findingFor, HOUSE } from "./street/findings";
import type { Scene } from "./street/Street";

const { plot } = HOUSE;
const PLOT_CENTER = planToLngLat(plot, [plot.width / 2, plot.depth / 2]);
const TITLE = "text-balance text-[clamp(2.5rem,5.2vw,5rem)] font-semibold leading-[0.96] tracking-[-0.03em] font-stretch-[82%]";
const TEXT = "mt-6 max-w-[44ch] text-lg leading-relaxed text-navy-50";

function Words({ question, test, note, fixed }: { question: string; test: TestResult; note?: string; fixed?: boolean }) {
  return (
    <>
      <p className="mb-5 text-lg text-navy-50">{question}</p>
      <h2 className={TITLE}>{test.title}</h2>
      <p className={TEXT}>{test.detail}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="rounded-md bg-white px-3 py-1.5"><StatusBadge status={test.status} label={fixed ? "Fixed" : undefined} /></span>
        {note && <p className="max-w-[36ch] text-sm leading-relaxed text-navy-100">{note}</p>}
      </div>
    </>
  );
}

function sceneFor(id: string, question: string, { test, fix, fixedHouse }: Finding, camera: Scene["camera"], note?: string): Scene {
  return {
    id, camera, drawing: drawFinding(HOUSE, test), words: <Words question={question} test={test} note={note} />,
    fixed: fix && fixedHouse
      ? { drawing: drawFinding(fixedHouse, fix.after), words: <Words question={fix.title} test={fix.after} note={`Trade-off: ${fix.tradeoff}`} fixed /> }
      : undefined,
  };
}

export function landingScenes(): Scene[] {
  const car = findingFor("carFit");
  const above = { center: PLOT_CENTER, pitch: 0, bearing: plot.bearingDeg, close: true };
  return [
    {
      id: "top", drawing: NOTHING, camera: { center: PLOT_CENTER, zoom: 16.4, pitch: 62, bearing: 330, words: "bottom" },
      words: (
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <h1 className="text-balance text-[clamp(3.1rem,8.6vw,9rem)] font-semibold leading-[0.88] tracking-[-0.035em] font-stretch-[78%]">
            Find the mistakes in your house before you build it.
          </h1>
          <div className="lg:pb-2">
            <p className="text-lg leading-relaxed text-navy-50">
              Put your future home on its real plot, walk through it in 3D and test it for your own family.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 lg:flex-col">
              <ButtonLink href="/studio" variant="primary" className="min-h-13 px-6">Start with my plot<Icon name="arrowRight" /></ButtonLink>
              <ButtonLink href="/studio?sample=1" variant="onNavy" className="min-h-13 px-6">Try a sample house</ButtonLink>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "plot", drawing: drawPlotOnly(HOUSE), camera: { center: PLOT_CENTER, zoom: 18.7, pitch: 50, bearing: plot.bearingDeg, words: "right" },
      words: (
        <>
          <h2 className={TITLE}>It starts on a real street</h2>
          <p className={TEXT}>
            This one is in Islamabad. The outline is a 25 × 45 ft plot (7.6 × 13.7 m). Choose your own on the satellite map,
            and Planova brings in the buildings around it.
          </p>
        </>
      ),
    },
    sceneFor("guest", "We put a sample house on this plot and followed a guest to the washroom.", findingFor("guestPrivacy"), { ...above, zoom: 20.9, words: "left" }),
    sceneFor("neighbour", "Then we looked out of the neighbours' windows.", findingFor("neighbourView"), { ...above, center: planToLngLat(plot, [plot.width / 2, 10.5]), zoom: 20.5, words: "right" },
      "Neighbour windows and heights are estimates. You can correct the floors."),
    {
      id: "car", drawing: drawCar(HOUSE, car.test), camera: { ...above, center: planToLngLat(plot, [plot.width / 2, 2.5]), zoom: 21.4, words: "left" },
      words: <Words question="Last, we parked the family car." test={car.test} note="A typical sedan, drawn to scale." />,
    },
  ];
}
