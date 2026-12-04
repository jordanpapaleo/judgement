import { beforeEach, expect, it } from "vitest";
import { useUIStore } from "./ui";

beforeEach(() => useUIStore.setState({ settingsTab: null }));

it("opens Settings on General by default", () => {
  useUIStore.getState().openSettings();
  expect(useUIStore.getState().settingsTab).toBe("general");
});

it("still deep-links to the Agents tab", () => {
  useUIStore.getState().openSettings("agents");
  expect(useUIStore.getState().settingsTab).toBe("agents");
});
