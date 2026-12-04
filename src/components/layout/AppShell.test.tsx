import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_FILTER } from "../../lib/knowledge";
import { reportPanelError, usePanelErrors } from "../../store/errors";
import { judgementLayout } from "../../store/layout";
import { useUIStore } from "../../store/ui";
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
  useUIStore.setState({
    history: [{ name: "learnings" }],
    index: 0,
    screen: { name: "learnings" },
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
    for (const name of ["Split right", "Split down", "Expand pane", "Close pane"]) {
      expect(within(pane).getByRole("button", { name })).toBeDisabled();
    }
  });

  it("uses the shared nav rows and rail", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    expect(await screen.findByRole("button", { name: /Learnings/ })).toHaveClass("vt-nav-row");
    await userEvent.click(screen.getByRole("button", { name: "Toggle left panel" }));
    expect(screen.getByRole("navigation", { name: "Navigation" })).toHaveClass("w-[52px]");
  });

  it("keeps only Settings in the footer and lists Help with the views", async () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const nav = screen.getByRole("navigation", { name: "Navigation" });
    const settings = within(nav).getByRole("button", { name: "Settings" });
    const footer = settings.parentElement as HTMLElement;
    expect(within(footer).getAllByRole("button")).toEqual([settings]);
    const help = within(nav).getByRole("button", { name: /Help/ });
    expect(help).toHaveClass("vt-nav-row");
    await userEvent.click(help);
    expect(useUIStore.getState().screen).toEqual({ name: "help" });
    expect(help).toHaveAttribute("aria-current", "page");
  });

  it("shows the app name at the top of the left nav", () => {
    renderWithClient(<AppShell paused={false}>content</AppShell>);
    const nav = screen.getByRole("navigation", { name: "Navigation" });
    expect(within(nav).getByText("Judgement")).toHaveClass("font-semibold", "px-2", "py-2");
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
    await userEvent.click(screen.getByRole("button", { name: "Add tool" }));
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
