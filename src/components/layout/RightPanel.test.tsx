import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { resetChats } from "../../lib/chat";
import { usePanelErrors } from "../../store/errors";
import { judgementRightDock } from "../../store/layout";
import { backend } from "../../test/backend";
import { RightPanel, resetHomeLookup } from "./RightPanel";

const { homeDir } = vi.hoisted(() => ({ homeDir: vi.fn() }));
vi.mock("@tauri-apps/api/path", () => ({ homeDir }));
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

const CREATE = "plugin:voltron-chat|chat_create";
const GET = "plugin:voltron-chat|chat_get";

/** The chat plugin's commands, answered like the engine would. */
function chatPlugin() {
  const chat = {
    id: "c1",
    scope: "judgement",
    title: "New chat",
    runtime: "claude-code",
    runtimeSessionId: null,
    model: null,
    connection: null,
    status: "idle",
    primaryFolder: "/Users/me",
    folders: [],
    updatedAt: "2026-12-03T09:00:00Z",
    extra: {},
  };
  backend.on("plugin:voltron-chat|chat_create", () => chat);
  backend.on("plugin:voltron-chat|chat_get", () => chat);
  backend.on("plugin:voltron-chat|chat_events", () => []);
  backend.on("plugin:voltron-chat|connections_list", () => []);
  backend.on("plugin:voltron-chat|chat_pending_access", () => []);
  backend.on("plugin:voltron-chat|agents_status", () => ({
    claude: { installed: false, path: null, version: null, loggedIn: false },
    codex: { installed: false, version: null, signedIn: false, plan: null, models: [] },
  }));
}

beforeEach(() => {
  backend.reset();
  localStorage.clear();
  resetChats();
  resetHomeLookup();
  usePanelErrors.setState({ message: null });
  for (const group of Object.values(judgementRightDock.getState().groups)) {
    for (const tab of group.tabs) judgementRightDock.closeTab(tab.id);
  }
  homeDir.mockReset();
  homeDir.mockResolvedValue("/Users/me");
  chatPlugin();
});

async function openChat() {
  fireEvent.click(await screen.findByRole("button", { name: "Add tool" }));
  const items = await screen.findAllByRole("menuitem");
  expect(items[0]).toHaveTextContent("Chat");
  fireEvent.click(screen.getByRole("menuitem", { name: "Chat" }));
}

it("Chat is first under + and creates a chat in the home folder", async () => {
  render(<RightPanel />);
  await waitFor(() => expect(homeDir).toHaveBeenCalled());
  await openChat();
  await waitFor(() =>
    expect(backend.callsTo(CREATE)).toEqual([
      expect.objectContaining({ scope: "judgement", primary: "/Users/me" }),
    ]),
  );
  expect(await screen.findByRole("tab", { name: "New chat" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

it("a Chat tab reopens its chat after remount", async () => {
  const first = render(<RightPanel />);
  await openChat();
  await waitFor(() => expect(backend.callsTo(CREATE)).toHaveLength(1));
  await waitFor(() => expect(backend.callsTo(GET)).toHaveLength(1));
  first.unmount();

  // Reopening the app: a fresh engine and store, the saved dock.
  resetChats();
  backend.calls = [];
  render(<RightPanel />);
  await waitFor(() => expect(backend.callsTo(GET)).toEqual([{ id: "c1" }]));
  expect(backend.callsTo(CREATE)).toHaveLength(0);
});

it("a failed home lookup still creates the chat, and reports the error", async () => {
  homeDir.mockRejectedValue(new Error("no home"));
  render(<RightPanel />);
  await openChat();
  await waitFor(() => expect(backend.callsTo(CREATE)).toHaveLength(1));
  expect(backend.callsTo(CREATE)[0].primary).toBeNull();
  await waitFor(() => expect(usePanelErrors.getState().message).toContain("no home"));
});
