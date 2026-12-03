// Side panels (open/width), shared Voltron state saved per machine.
import {
  type Bounds,
  createPaneLayout,
  createPanelLayout,
  singlePane,
} from "@jordanpapaleo/voltron-ui";

export const NAV_BOUNDS: Bounds = { min: 180, max: 360, initial: 220 };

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
