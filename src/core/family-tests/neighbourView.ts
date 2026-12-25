import type { House, Neighbour, Opening, Room, TestResult, Vec3 } from "@/core/contracts";
import { TARGET_HEIGHT, VISIBLE_SHARE_LIMIT } from "./constants";
import { look, type Viewpoint, viewpointsOf } from "./sightLines";
import type { FamilyTest } from "./types";

const base = { testId: "neighbourView" } as const;
const GRID = 6;
const MAX_RAYS_SHOWN = 9;

interface View { room: Room; window: Opening; view: Viewpoint; share: number; throughGlass: Vec3[]; visible: Set<Vec3> }

/** Points spread evenly over the bedroom, at the height of someone sitting on a bed. */
function pointsIn(room: Room, house: House): Vec3[] {
  const z = room.floor * house.storeyHeight + TARGET_HEIGHT;
  const step = (i: number) => (i + 0.5) / GRID;
  return Array.from({ length: GRID * GRID }, (_, i): Vec3 =>
    [room.x + room.w * step(i % GRID), room.y + room.d * step(Math.floor(i / GRID)), z]);
}

function allViews(house: House, neighbours: Neighbour[]): View[] {
  const viewpoints = neighbours.flatMap((neighbour) => viewpointsOf(neighbour, house));
  return house.rooms.filter(({ type }) => type === "bedroom").flatMap((room) => {
    const points = pointsIn(room, house);
    const windows = house.openings.filter(({ kind, between }) => kind === "window" && between.includes(room.id));
    return windows.flatMap((window) => viewpoints.map((view): View => {
      const sights = points.map((point) => ({ point, ...look(house, neighbours, window, view, point) }));
      const visible = sights.filter((sight) => sight.visible).map(({ point }) => point);
      return { room, window, view, share: visible.length / points.length, visible: new Set(visible), throughGlass: sights.filter((s) => s.throughGlass).map(({ point }) => point) };
    }));
  });
}

function raysOf({ view, throughGlass, visible }: View): NonNullable<TestResult["evidence"]["rays"]> {
  const every = Math.max(1, Math.ceil(throughGlass.length / MAX_RAYS_SHOWN));
  return throughGlass.filter((_, i) => i % every === 0).map((to) => ({ from: view.eye, to, blocked: !visible.has(to) }));
}

const percent = (share: number) => Math.round(share * 100);

/** Looks from estimated neighbour windows, through ours, into every bedroom. */
export const neighbourView: FamilyTest = (house, { neighbours }) => {
  const views = allViews(house, neighbours);
  if (!views.length) {
    return {
      ...base, status: "not-applicable", title: "No neighbour view to test",
      detail: "There are no neighbours or bedroom windows on this plan yet.", evidence: {},
    };
  }
  const limit = percent(VISIBLE_SHARE_LIMIT);
  const worst = views.reduce((a, b) => (b.share > a.share || (b.share === a.share && b.throughGlass.length > a.throughGlass.length) ? b : a));
  const measured = { value: percent(worst.share), unit: "% of the bedroom visible", target: limit };
  const exposed = [...new Set(views.filter(({ share }) => share > VISIBLE_SHARE_LIMIT).map(({ room }) => room))];
  if (!exposed.length) {
    const screened = worst.window.screen !== "none" && worst.throughGlass.length > 0;
    return {
      ...base, status: "pass", title: "Your neighbours can't see into your bedrooms",
      detail: screened ? "The privacy screen breaks the view from their windows." : `At most ${measured.value}% of any bedroom can be seen from their windows.`,
      measured, evidence: { rays: raysOf(worst), roomIds: [worst.room.id] },
    };
  }
  const away = Math.hypot(worst.view.eye[0] - worst.window.center[0], worst.view.eye[1] - worst.window.center[1]);
  return {
    ...base, status: "fail", title: "Your neighbour can see into your bedroom",
    detail: `From a window about ${away.toFixed(0)} m away, ${measured.value}% of this room is visible: ${worst.room.label}.`,
    measured, evidence: { rays: raysOf(worst), roomIds: exposed.map(({ id }) => id) },
  };
};
