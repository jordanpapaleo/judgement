// Side panels (open/width), shared Voltron state saved per machine.
import {
  type Bounds,
  createDock,
  createPaneLayout,
  createPanelLayout,
  type DockTool,
  emptyDock,
  singlePane,
  stackLayout,
} from "@jordanpapaleo/voltron-ui";

export const NAV_BOUNDS: Bounds = { min: 180, max: Number.POSITIVE_INFINITY, initial: 220 };

/** Reads the pre-Voltron `judgement-layout` save: `{ leftOpen, navWidth }`. */
function migrateOldLayout() {
  const old = JSON.parse(localStorage.getItem("judgement-layout") ?? "null");
  if (!old || typeof old !== "object") return null;
  return { left: { open: old.leftOpen, width: old.navWidth } };
}

export const judgementLayout = createPanelLayout({
  storageKey: "judgement.panels",
  left: { bounds: NAV_BOUNDS },
  right: { open: false },
  migrate: migrateOldLayout,
});

/** The center pane workspace. One pane for now; splitting arrives per content type. */
export const judgementPanes = createPaneLayout({
  storageKey: "judgement.panes",
  initial: singlePane("main"),
});

/** The right panel's Dock. No tools yet. */
export const judgementRightDock = createDock({
  storageKey: "judgement.dock.right",
  initial: emptyDock("main"),
});

/** The left panel's tools, the one source: a locked header, then the nav. */
export const LEFT_TOOLS: DockTool[] = [
  { id: "header", label: "Judgement", locked: true },
  { id: "nav", label: "Navigation" },
];
const LEFT_TOOL_IDS = LEFT_TOOLS.map((t) => t.id);

const LEFT_HEADER = { id: "header", tool: "header" };

/**
 * The left panel's Dock: the locked header over the nav, top to bottom. A
 * saved dock naming a tool the panel no longer offers loses that window.
 */
export function createLeftDock(storageKey = "judgement.dock.left") {
  const dock = createDock({
    storageKey,
    initial: stackLayout([LEFT_HEADER, { id: "nav", tool: "nav" }]),
    locked: [LEFT_HEADER],
  });
  for (const group of Object.values(dock.getState().groups)) {
    for (const tab of group.tabs) if (!LEFT_TOOL_IDS.includes(tab.tool)) dock.closeTab(tab.id);
  }
  return dock;
}

export const judgementLeftDock = createLeftDock();
