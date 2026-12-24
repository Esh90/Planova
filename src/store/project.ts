import { create } from "zustand";
import type { Brief, House, HousePatch, Neighbour, PatchError, Plot, Result, TestResult, WorldMode } from "@/core/contracts";
import { applyPatch } from "@/core/layout/applyPatch";
import { sampleBrief, sampleHouse, sampleNeighbours, samplePlot } from "@/core/fixtures";

interface ProjectState {
  plot: Plot | null;
  neighbours: Neighbour[];
  brief: Brief;
  house: House | null;
  history: House[];
  mode: WorldMode;
  activeTest: TestResult | null;
  setPlot(plot: Plot, neighbours: Neighbour[]): void;
  setNeighbours(neighbours: Neighbour[]): void;
  updateBrief(brief: Partial<Brief>): void;
  setHouse(house: House): void;
  patchHouse(patch: HousePatch): Result<House, PatchError>;
  undo(): void;
  setMode(mode: WorldMode): void;
  showTest(test: TestResult | null): void;
  loadSample(): void;
}

export const useProject = create<ProjectState>()((set, get) => ({
  plot: null,
  neighbours: [],
  brief: { people: [], mustHaves: [] },
  house: null,
  history: [],
  mode: "orbit",
  activeTest: null,
  setPlot: (plot, neighbours) => set({ plot, neighbours }),
  setNeighbours: (neighbours) => set({ neighbours }),
  updateBrief: (brief) => set((state) => ({ brief: { ...state.brief, ...brief } })),
  setHouse: (house) => set({ house, history: [], activeTest: null }),
  patchHouse: (patch) => {
    const { house, history } = get();
    if (!house) return { ok: false, error: { code: "not-found", message: "Draw a floor plan first." } };
    const result = applyPatch(house, patch);
    if (result.ok) set({ house: result.value, history: [...history, house] });
    return result;
  },
  undo: () => set(({ house, history }) => ({ house: history.at(-1) ?? house, history: history.slice(0, -1), activeTest: null })),
  setMode: (mode) => set({ mode }),
  showTest: (activeTest) => set({ activeTest }),
  loadSample: () => set({
    plot: samplePlot, neighbours: sampleNeighbours, brief: sampleBrief, house: sampleHouse, history: [], activeTest: null,
  }),
}));
