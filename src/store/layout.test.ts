import { beforeEach, describe, expect, it } from "vitest";
import { createLeftDock } from "./layout";

const KEY = "test.dock.left";
beforeEach(() => localStorage.clear());

function windows(dock: ReturnType<typeof createLeftDock>) {
  const { layout, groups } = dock.getState();
  const root = layout.root;
  expect(root.type).toBe("split");
  if (root.type !== "split") return [];
  expect(root.direction).toBe("column");
  return root.children.map((c) => groups[c.id]?.tabs[0]?.tool);
}

describe("left dock", () => {
  it("is the header over the nav, top to bottom, with the header locked", () => {
    const dock = createLeftDock(KEY);
    expect(windows(dock)).toEqual(["header", "nav"]);
    expect(dock.isLocked("header")).toBe(true);
    expect(dock.isLocked("nav")).toBe(false);
    dock.closeTab("header");
    expect(windows(dock)).toEqual(["header", "nav"]);
  });

  it("drops a saved window for a tool it no longer offers", () => {
    const first = createLeftDock(KEY);
    first.openTab({ id: "old-1", tool: "old-thing" }, "nav");
    expect(JSON.stringify(first.getState())).toContain("old-thing");
    const dock = createLeftDock(KEY);
    expect(JSON.stringify(dock.getState())).not.toContain("old-thing");
    expect(windows(dock)).toEqual(["header", "nav"]);
  });

  it("puts a header missing from a saved dock back at the top", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        layout: { root: { type: "pane", id: "nav" }, activeId: "nav", maximizedId: null },
        groups: { nav: { tabs: [{ id: "nav", tool: "nav" }], activeTabId: "nav" } },
      }),
    );
    const dock = createLeftDock(KEY);
    expect(windows(dock)).toEqual(["header", "nav"]);
  });
});
