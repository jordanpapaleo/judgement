import { TYPOGRAPHY_KEY } from "@jordanpapaleo/voltron-ui";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SettingsTab } from "../../store/ui";
import { backend, overview, renderWithClient } from "../../test/backend";
import { SettingsModal } from "./SettingsModal";

beforeEach(() => {
  backend.reset();
  backend.on("overview", () => overview());
  backend.on("gauge", () => ({
    since: "2026-10-19T00:00:00Z",
    by_temperature: [{ label: "warm", candidates: 6, confirmed: 3, denied: 1, sessions: 10 }],
    by_model: [{ label: "gpt-6.1-sol", candidates: 4, confirmed: 1, denied: 3, sessions: 4 }],
  }));
  backend.on("get_autostart", () => false);
  backend.on("backup_summary", () => ({
    dir: "/b",
    manual_count: 0,
    auto_count: 0,
    last_backup_at: null,
  }));
  backend.on("cli_link_status", () => ({
    link_path: "/Users/me/.local/bin/judgement",
    target: null,
    linked: false,
    conflict: null,
    in_applications: false,
  }));
  backend.on("store_info", () => ({
    store_path: "/s/judgement.sqlite",
    backups_dir: "/b",
    error: null,
  }));
});

describe("SettingsModal", () => {
  it("sets the temperature", async () => {
    backend.on("set_auto_learn", () => overview().settings);
    renderWithClient(<SettingsModal tab="agents" onClose={vi.fn()} />);
    await userEvent.click(await screen.findByRole("radio", { name: "Warm" }));
    await waitFor(() => expect(backend.callsTo("set_auto_learn")).toEqual([{ autoLearn: "warm" }]));
  });

  it("saves the analyzer as an argument array", async () => {
    backend.on("set_analyzer", () => overview().settings);
    renderWithClient(<SettingsModal tab="agents" onClose={vi.fn()} />);
    const command = await screen.findByLabelText(/Analyzer command/);
    await userEvent.clear(command);
    await userEvent.type(command, `codex exec --model "gpt 6.1" -`);
    await userEvent.click(screen.getByRole("button", { name: "Save Analyzer" }));
    await waitFor(() =>
      expect(backend.callsTo("set_analyzer")).toEqual([
        {
          analyzer: {
            argv: ["codex", "exec", "--model", "gpt 6.1", "-"],
            model: "claude-opus-5-5",
          },
        },
      ]),
    );
  });

  it("shows confirm rates from the gauge", async () => {
    renderWithClient(<SettingsModal tab="agents" onClose={vi.fn()} />);
    expect(await screen.findByText("75%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
  });

  it("resumes when paused", async () => {
    backend.on("overview", () => overview({ participation: "paused" }));
    backend.on("set_participation", () => overview().settings);
    renderWithClient(<SettingsModal tab="agents" onClose={vi.fn()} />);
    await userEvent.click(await screen.findByRole("button", { name: "Resume Judgement" }));
    await waitFor(() =>
      expect(backend.callsTo("set_participation")).toEqual([{ participation: "active" }]),
    );
  });

  it("switches themes and remembers the choice", async () => {
    renderWithClient(<SettingsModal tab="themes" onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("radio", { name: "Dracula" }));
    expect(document.documentElement.dataset.theme).toBe("dracula");
    expect(localStorage.getItem("judgement-theme")).toBe("dracula");
  });

  it("only offers the CLI link from the packaged app", async () => {
    renderWithClient(<SettingsModal tab="general" onClose={vi.fn()} />);
    expect(await screen.findByText(/only available in the packaged app/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Link judgement/ })).toBeDisabled();
  });

  it("uses the shared Settings layout with sections on the left", async () => {
    renderWithClient(<SettingsModal tab="typography" onClose={vi.fn()} />);
    expect(screen.getByRole("tablist", { name: "Settings sections" })).toHaveAttribute(
      "aria-orientation",
      "vertical",
    );
    expect(screen.getByRole("heading", { name: "Typography" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Font size" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Line height" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Font" })).toBeInTheDocument();
  });

  it("orders sections General, Typography, Themes, Models, Terminal, Agents", () => {
    renderWithClient(<SettingsModal tab="general" onClose={vi.fn()} />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "General",
      "Typography",
      "Themes",
      "Models",
      "Terminal",
      "Agents",
    ]);
  });

  it("persists a typography change to the shared key", async () => {
    localStorage.clear();
    renderWithClient(<SettingsModal tab="typography" onClose={vi.fn()} />);
    fireEvent.change(screen.getByRole("slider", { name: "Font size" }), {
      target: { value: "20" },
    });
    expect(JSON.parse(localStorage.getItem(TYPOGRAPHY_KEY) ?? "{}")).toMatchObject({
      fontSize: 20,
    });
    await userEvent.click(screen.getByRole("button", { name: "Restore Defaults" }));
    expect(JSON.parse(localStorage.getItem(TYPOGRAPHY_KEY) ?? "{}")).toEqual({});
  });

  it("follows a deep link to another section while open", async () => {
    function Host() {
      const [tab, setTab] = useState<SettingsTab>("typography");
      return (
        <>
          <button type="button" onClick={() => setTab("themes")}>
            Link to themes
          </button>
          <SettingsModal tab={tab} onClose={vi.fn()} />
        </>
      );
    }
    renderWithClient(<Host />);
    await userEvent.click(screen.getByRole("button", { name: "Link to themes" }));
    expect(screen.getByRole("tab", { name: "Themes" })).toHaveAttribute("aria-selected", "true");
  });

  it("closes on Escape", async () => {
    const onClose = vi.fn();
    renderWithClient(<SettingsModal tab="typography" onClose={onClose} />);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});

describe("SettingsModal tool sections", () => {
  it("has Models and Terminal", async () => {
    backend.on("plugin:voltron-chat|agents_status", () => ({
      claude: {
        installed: true,
        path: "/opt/homebrew/bin/claude",
        version: "2.1.328",
        loggedIn: false,
        authMethod: null,
        email: null,
        plan: null,
        loginExpiresAt: null,
      },
      codex: { installed: false, version: null, signedIn: false, plan: null, models: [] },
    }));
    renderWithClient(<SettingsModal tab="agents" onClose={vi.fn()} />);
    const names = screen.getAllByRole("tab").map((t) => t.textContent);
    expect(names).toEqual(["General", "Typography", "Themes", "Models", "Terminal", "Agents"]);
    await userEvent.click(screen.getByRole("tab", { name: "Models" }));
    expect(await screen.findByText("Not signed in")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Terminal" }));
    expect(screen.getByRole("heading", { name: "Terminal" })).toBeInTheDocument();
  });
});
