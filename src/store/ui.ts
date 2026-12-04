// Which screen is showing, with Back/Forward history like Helm's, plus the
// Knowledge filter (the sidebar's Scopes and Tags sections drive it).
import { createHistory } from "@jordanpapaleo/voltron-ui";
import { create } from "zustand";
import { EMPTY_FILTER, type KnowledgeFilter } from "../lib/knowledge";

export type Section = "learnings" | "knowledge";

export type Screen =
  | { name: Section }
  | { name: "edit"; id: string }
  | { name: "combine"; ids: string[] }
  | { name: "help" };

export type SettingsTab = "agents" | "typography" | "themes" | "general" | "models";

const start: Screen = { name: "learnings" };

// Back/Forward history comes from Voltron UI (default dedupe and 100-step cap).
export const nav = createHistory<Screen>({ initial: start });

interface UIStore {
  /** Mirrors `nav.getState().current` so existing readers keep working. */
  screen: Screen;
  navigate: (screen: Screen) => void;

  filter: KnowledgeFilter;
  setFilter: (patch: Partial<KnowledgeFilter>) => void;

  settingsTab: SettingsTab | null;
  openSettings: (tab?: SettingsTab) => void;
  closeSettings: () => void;
}

export const useUIStore = create<UIStore>((set, get) => ({
  screen: start,
  navigate: (screen) => {
    nav.push(screen);
  },

  filter: EMPTY_FILTER,
  setFilter: (patch) => set({ filter: { ...get().filter, ...patch } }),

  settingsTab: null,
  openSettings: (tab = "general") => set({ settingsTab: tab }),
  closeSettings: () => set({ settingsTab: null }),
}));

// Back, Forward, the shortcuts and navigate() all move `nav`; keep `screen` in step.
nav.subscribe(() => {
  const { current } = nav.getState();
  if (useUIStore.getState().screen !== current) useUIStore.setState({ screen: current });
});
