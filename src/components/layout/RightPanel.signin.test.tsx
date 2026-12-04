import { render, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useUIStore } from "../../store/ui";
import { RightPanel } from "./RightPanel";

const { chatToolSpy } = vi.hoisted(() => ({ chatToolSpy: vi.fn() }));
vi.mock("@tauri-apps/api/path", () => ({ homeDir: async () => "/Users/me" }));
vi.mock("@jordanpapaleo/voltron-ui/chat", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@jordanpapaleo/voltron-ui/chat")>();
  return {
    ...actual,
    chatTool: (options: Parameters<typeof actual.chatTool>[0]) => {
      chatToolSpy(options);
      return actual.chatTool(options);
    },
  };
});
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

it("the chat model picker's sign-in opens Settings on Models", async () => {
  useUIStore.setState({ settingsTab: null });
  render(<RightPanel />);
  await waitFor(() => expect(chatToolSpy).toHaveBeenCalled());
  chatToolSpy.mock.calls.at(-1)?.[0].onSignIn();
  expect(useUIStore.getState().settingsTab).toBe("models");
});
