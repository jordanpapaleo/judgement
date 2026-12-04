import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_FILTER } from "../../lib/knowledge";
import { reportPanelError, usePanelErrors } from "../../store/errors";
import { judgementLayout, judgementLeftDock } from "../../store/layout";
import { nav, useUIStore } from "../../store/ui";
import { backend, item, overview, renderWithClient } from "../../test/backend";
import { AppShell } from "./AppShell";

vi.mock("@tauri-apps/api/path", () => ({ homeDir: async () => "/Users/me" }));

// The real xterm runs here (it lives in Voltron's dependencies); give jsdom what it needs.
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

beforeEach(() => {
  backend.reset();
  backend.on("overview", () => overview());
  backend.on("list_items", () => [
    item({ tags: ["testing"] }),
    item({ id: "B", tags: ["react"], repo_root: "/w/ui/.git" }),
  ]);
  localStorage.clear();
  judgementLayout.setOpen("left", true);
  judgementLayout.setOpen("right", false);
  judgementLayout.resize("left", 220);
  nav.reset({ name: "learnings" });
  useUIStore.setState({
    filter: EMPTY_FILTER,
    settingsTab: null,
  });
  usePanelErrors.setState({ message: null });
});

describe("AppShell", () => {
  it("collapses the left column to an icon rail with Settings at the bottom", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    expect(await screen.findByText("Scopes")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Toggle left panel" }));

    const rail = screen.getByRole("navigation", { name: "Navigation" });
    expect(within(rail).queryByText("Scopes")).not.toBeInTheDocument();
    expect(within(rail).getByRole("button", { name: "Learnings" })).toBeInTheDocument();
    expect(within(rail).getByRole("button", { name: "Knowledge" })).toBeInTheDocument();
    await userEvent.click(within(rail).getByRole("button", { name: "Settings" }));
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("judgement.panels") ?? "{}").left.open).toBe(false);
  });

  it("navigates with Back and Forward", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const back = screen.getByRole("button", { name: "Back" });
    expect(back).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /Knowledge/ }));
    expect(useUIStore.getState().screen).toEqual({ name: "knowledge" });
    await userEvent.click(back);
    expect(useUIStore.getState().screen).toEqual({ name: "learnings" });
    await userEvent.click(screen.getByRole("button", { name: "Forward" }));
    expect(useUIStore.getState().screen).toEqual({ name: "knowledge" });
  });

  it("steps back and forward with the keyboard, but not while typing", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    act(() => useUIStore.getState().navigate({ name: "knowledge" }));
    act(() => useUIStore.getState().navigate({ name: "help" }));
    await userEvent.keyboard("{Meta>}[[{/Meta}");
    expect(useUIStore.getState().screen).toEqual({ name: "knowledge" });
    await userEvent.keyboard("{Meta>}{ArrowLeft}{/Meta}");
    expect(useUIStore.getState().screen).toEqual({ name: "learnings" });
    await userEvent.keyboard("{Meta>}]{/Meta}");
    expect(useUIStore.getState().screen).toEqual({ name: "knowledge" });

    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    await userEvent.keyboard("{Meta>}{ArrowLeft}{/Meta}");
    expect(useUIStore.getState().screen).toEqual({ name: "knowledge" });
    input.remove();
  });

  it("shows an empty state when going back to a deleted item", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    act(() => useUIStore.getState().navigate({ name: "edit", id: "gone" }));
    act(() => useUIStore.getState().navigate({ name: "knowledge" }));
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(useUIStore.getState().screen).toEqual({ name: "edit", id: "gone" });
    expect(screen.getByRole("region", { name: "Edit" })).toBeInTheDocument();
  });

  it("does not push a step for the screen you are already on", () => {
    useUIStore.getState().navigate({ name: "knowledge" });
    useUIStore.getState().navigate({ name: "knowledge" });
    expect(nav.getState().entries).toHaveLength(2);
  });

  it("filters Knowledge from the Tags and Scopes sections", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    await userEvent.click(await screen.findByRole("button", { name: /^#\s*react/ }));
    expect(useUIStore.getState().filter.tag).toBe("react");
    expect(useUIStore.getState().screen).toEqual({ name: "knowledge" });
    await userEvent.click(screen.getByRole("button", { name: /^ui/ }));
    expect(useUIStore.getState().filter.scope).toBe("/w/ui/.git");
  });

  it("pauses from the toolbar", async () => {
    backend.on("set_participation", () => overview().settings);
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const pill = screen.getByRole("button", { name: "Pause Judgement" });
    expect(pill).toHaveClass("vt-status-pill");
    expect(pill).toHaveTextContent("Active");
    expect(pill.querySelector(".vt-status-ok")).toBeInTheDocument();
    await userEvent.click(pill);
    expect(backend.callsTo("set_participation")).toEqual([{ participation: "paused" }]);
  });

  it("opens an empty right panel from the toolbar", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    expect(screen.queryByRole("complementary", { name: "Side panel" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Toggle right panel" }));
    const panel = screen.getByRole("complementary", { name: "Side panel" });
    expect(panel).toHaveTextContent("Nothing here yet");
    expect(within(panel).getByRole("button", { name: "Add tool" })).toBeInTheDocument();
    expect(screen.getByRole("separator", { name: "Resize right panel" })).toBeInTheDocument();
  });

  it("keeps the center as the single padded scroller, inside one pane", () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const pane = screen.getByRole("region", { name: "Learnings" });
    expect(within(pane).getByText("content")).toHaveClass("overflow-y-auto", "px-8", "py-6");
    // Hidden, not disabled: the main panel header keeps its title and no controls.
    expect(
      within(pane.querySelector("header") as HTMLElement).queryAllByRole("button"),
    ).toHaveLength(0);
  });

  it("uses the shared nav rows and rail", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    expect(await screen.findByRole("button", { name: /Learnings/ })).toHaveClass("vt-nav-row");
    await userEvent.click(screen.getByRole("button", { name: "Toggle left panel" }));
    expect(screen.getByRole("navigation", { name: "Navigation" })).toHaveClass("w-[52px]");
  });

  it("keeps Settings in the panel footer and lists Help with the views", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const nav = screen.getByRole("navigation", { name: "Navigation" });
    expect(within(nav).queryByRole("button", { name: "Settings" })).not.toBeInTheDocument();
    const footer = document.querySelector("[data-vt-panel-footer]") as HTMLElement;
    expect(within(footer).getAllByRole("button")).toEqual([
      within(footer).getByRole("button", { name: "Settings" }),
    ]);
    const help = within(nav).getByRole("button", { name: /Help/ });
    expect(help).toHaveClass("vt-nav-row");
    await userEvent.click(help);
    expect(useUIStore.getState().screen).toEqual({ name: "help" });
    expect(help).toHaveAttribute("aria-current", "page");
  });

  it("keeps Settings reachable after the Nav window is closed", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const navTab = Object.values(judgementLeftDock.getState().groups)
      .flatMap((g) => g.tabs)
      .find((t) => t.tool === "nav");
    act(() => judgementLeftDock.closeTab(navTab?.id as string));
    expect(screen.queryByRole("navigation", { name: "Navigation" })).not.toBeInTheDocument();
    try {
      await userEvent.click(screen.getByRole("button", { name: "Settings" }));
      expect(screen.getByRole("dialog", { name: "Settings" })).toBeInTheDocument();
    } finally {
      act(() => {
        judgementLeftDock.openTool({ id: "nav" });
      });
    }
  });

  it("shows the app name in a locked header window above the nav", () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const header = screen.getByRole("region", { name: "Judgement" });
    expect(screen.getByText("Judgement")).toHaveClass("font-semibold", "px-2", "py-2");
    expect(within(header).queryByRole("button")).not.toBeInTheDocument();
    expect(within(header).queryByRole("tablist")).not.toBeInTheDocument();
    const nav = screen.getByRole("region", { name: "Navigation" });
    expect(header.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the left panel open in a narrow window", () => {
    window.innerWidth = 500;
    window.dispatchEvent(new Event("resize"));
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    expect(screen.getByRole("region", { name: "Navigation" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Learnings/ })).toHaveClass("vt-nav-row");
    window.innerWidth = 1024;
  });

  it("reopens the closed panel from a rail icon and navigates", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    await userEvent.click(screen.getByRole("button", { name: "Toggle left panel" }));
    const rail = screen.getByRole("navigation", { name: "Navigation" });
    await userEvent.click(within(rail).getByRole("button", { name: /Knowledge/ }));
    expect(useUIStore.getState().screen).toEqual({ name: "knowledge" });
    expect(JSON.parse(localStorage.getItem("judgement.panels") ?? "{}").left.open).toBe(true);
    expect(screen.getByRole("region", { name: "Navigation" })).toBeInTheDocument();
    expect(judgementLeftDock.getState().layout.activeId).toBe("nav");
  });

  it("shows Paused as a warning status that resumes on click", () => {
    renderWithClient(<AppShell paused={true}>content</AppShell>);
    const pill = screen.getByRole("button", { name: "Resume Judgement" });
    expect(pill).toHaveTextContent("Paused");
    expect(pill.querySelector(".vt-status-warning")).toBeInTheDocument();
  });

  it("offers Terminal in the right panel, opening a shell in the home folder", async () => {
    backend.on("plugin:voltron-terminal|open", () => ({ id: "t1", title: "zsh" }));
    backend.on("plugin:voltron-terminal|list", () => []);
    backend.on("plugin:voltron-terminal|buffer", () => "");
    backend.on("plugin:voltron-terminal|resize", () => null);
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    await userEvent.click(screen.getByRole("button", { name: "Toggle right panel" }));
    await userEvent.click(
      within(screen.getByRole("complementary", { name: "Side panel" })).getByRole("button", {
        name: "Add tool",
      }),
    );
    expect(screen.getAllByRole("menuitem").map((m) => m.textContent)).toEqual(["Chat", "Terminal"]);
    await userEvent.click(screen.getByRole("menuitem", { name: "Terminal" }));
    await vi.waitFor(() =>
      expect(backend.callsTo("plugin:voltron-terminal|open")).toEqual([
        { scope: "judgement", cwd: null, command: null },
      ]),
    );
  });
});

describe("panel errors", () => {
  it("shows an error reported while Settings is open", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    useUIStore.getState().openSettings("models");
    expect(await screen.findByRole("dialog", { name: "Settings" })).toBeInTheDocument();
    act(() => reportPanelError("Couldn't save the connection", new Error("disk full")));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save the connection: disk full",
    );
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
